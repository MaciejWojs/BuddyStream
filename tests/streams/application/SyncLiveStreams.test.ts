import { afterEach, beforeEach, describe, expect, it, setSystemTime, spyOn } from 'bun:test';

import { broadcastStreams } from '@/modules/streams/api/streamBroadcast';
import { SyncLiveStreams } from '@/modules/streams/application/usecases/SyncLiveStreams';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

const start = new Date('2026-01-01T10:00:00.000Z');

function after(seconds: number) {
  return new Date(start.getTime() + seconds * 1_000);
}

beforeEach(() => {
  setSystemTime(start);
});

afterEach(() => {
  setSystemTime();
});

async function broadcast() {
  const context = appTest();
  const { createChannel, createStream, streams, users, video } = context;
  const owner = account('ada', 'ada@example.com');
  await users.save(owner);
  const channel = await createChannel.execute(owner.userId);
  const stream = await createStream.execute(
    owner.userId,
    channel.id,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa')
  );
  return {
    ...context,
    signal(on: boolean) {
      video.sessions = on ? [{ channelArn: channel.ivs?.arn.value ?? '', id: 'st-1', startedAt: start }] : [];
    },
    stored: async () => {
      const found = await streams.findById(stream.id);
      return { endedAt: found?.period.endedAt, status: found?.status.value };
    },
    stream
  };
}

describe('SyncLiveStreams', () => {
  it('starts a stream when the video arrives', async () => {
    const { signal, stored, syncLiveStreams } = await broadcast();

    await syncLiveStreams.execute();
    expect((await stored()).status).toBe('ready');

    signal(true);
    await syncLiveStreams.execute();
    await syncLiveStreams.execute();

    expect((await stored()).status).toBe('live');
  });

  it('ends a stream 30 s after the last signal, at the time it was lost', async () => {
    const { events, signal, stored, stream, syncLiveStreams } = await broadcast();
    const told: unknown[] = [];
    broadcastStreams(events, { send() {} }, { emitToRoom: (...args) => told.push(args) });
    signal(true);
    await syncLiveStreams.execute();

    signal(false);
    setSystemTime(after(60));
    await syncLiveStreams.execute();
    setSystemTime(after(89));
    await syncLiveStreams.execute();
    expect((await stored()).status).toBe('live');

    setSystemTime(after(90));
    await syncLiveStreams.execute();
    expect(await stored()).toEqual({ endedAt: after(60), status: 'ended' });
    expect(told).toEqual([
      [`stream:${stream.id.value}`, 'stream.ended', { endedAt: after(60).toISOString(), streamId: stream.id.value }]
    ]);
  });

  it('counts again after the signal has come back', async () => {
    const { signal, stored, syncLiveStreams } = await broadcast();
    signal(true);
    await syncLiveStreams.execute();

    signal(false);
    await syncLiveStreams.execute();
    signal(true);
    setSystemTime(after(20));
    await syncLiveStreams.execute();
    signal(false);
    setSystemTime(after(40));
    await syncLiveStreams.execute();

    expect((await stored()).status).toBe('live');
  });

  it('does not start the next stream with the session of the previous one', async () => {
    const { channels, createStream, signal, stream, streams, syncLiveStreams } = await broadcast();
    signal(true);
    await syncLiveStreams.execute();
    await streams.change(stream.id, (current) => current.markEnded(after(60)));
    const channel = await channels.findById(stream.channelId);
    const next = await createStream.execute(channel!.ownerId, stream.channelId, stream.title, stream.description);

    await syncLiveStreams.execute();

    expect((await streams.findById(next.id))?.status.value).toBe('ready');
  });

  it('changes nothing when IVS does not answer', async () => {
    const { signal, stored, syncLiveStreams, video } = await broadcast();
    signal(true);
    await syncLiveStreams.execute();
    spyOn(video, 'findLiveSessions').mockRejectedValue(new Error('IVS is down'));

    setSystemTime(after(600));
    await expect(syncLiveStreams.execute()).rejects.toThrow('IVS is down');

    expect((await stored()).status).toBe('live');
  });

  it('two instances start a stream and report no error', async () => {
    const { signal, stored, syncLiveStreams, useCases } = await broadcast();
    const another = useCases.streams.syncLiveStreams() as SyncLiveStreams;
    const errors = spyOn(console, 'error');
    signal(true);

    await Promise.all([syncLiveStreams.execute(), another.execute()]);

    expect((await stored()).status).toBe('live');
    expect(errors).not.toHaveBeenCalled();
  });

  it('gives the video of a channel without a prepared stream a private one like the last', async () => {
    const { signal, stream, streams, syncLiveStreams, video } = await broadcast();
    signal(true);
    await syncLiveStreams.execute();
    await streams.change(stream.id, (current) => current.markEnded(after(60)));
    await syncLiveStreams.execute();
    expect(await streams.findActiveByChannelId(stream.channelId)).toBeNull();

    video.sessions = [{ ...video.sessions[0]!, id: 'st-2', startedAt: after(100) }];
    await syncLiveStreams.execute();

    const next = await streams.findActiveByChannelId(stream.channelId);
    expect(next?.id.value).not.toBe(stream.id.value);
    expect(next).toMatchObject({ description: stream.description, isPublic: false, title: stream.title });
    expect(next?.status.value).toBe('live');
  });

  it('names the first stream of a channel after its owner', async () => {
    const { cancelStream, channels, signal, stream, streams, syncLiveStreams } = await broadcast();
    const channel = await channels.findById(stream.channelId);
    await cancelStream.execute(channel!.ownerId, stream.id);
    signal(true);

    await syncLiveStreams.execute();

    expect((await streams.findActiveByChannelId(stream.channelId))?.title.value).toBe('ada');
  });

  it('two instances create one stream and report no error', async () => {
    const { cancelStream, channels, signal, stream, streams, syncLiveStreams, useCases } = await broadcast();
    const channel = await channels.findById(stream.channelId);
    await cancelStream.execute(channel!.ownerId, stream.id);
    const errors = spyOn(console, 'error');
    signal(true);

    await Promise.all([syncLiveStreams.execute(), useCases.streams.syncLiveStreams()!.execute()]);

    expect(await streams.findActive()).toHaveLength(1);
    expect(errors).not.toHaveBeenCalled();
  });

  it('takes a stream off the air when it stays private for 30 minutes', async () => {
    const { channels, signal, stored, stream, syncLiveStreams, video } = await broadcast();
    const key = async () => (await channels.findById(stream.channelId))?.ivs?.encryptedStreamKey.value;
    const before = await key();
    signal(true);
    await syncLiveStreams.execute();

    setSystemTime(after(30 * 60 - 1));
    await syncLiveStreams.execute();
    expect((await stored()).status).toBe('live');
    expect(await key()).toBe(before);

    setSystemTime(after(30 * 60));
    await syncLiveStreams.execute();
    expect((await stored()).status).toBe('ended');
    expect(await key()).not.toBe(before);
    expect(video.sessions).toEqual([]);
  });

  it('shows a stream to everybody from its start when the owner wants it', async () => {
    const { channels, events, signal, stream, streams, syncLiveStreams, useCases, video } = await broadcast();
    const { ownerId } = (await channels.findById(stream.channelId))!;
    const announced: string[] = [];
    events.on('stream.started', ({ streamId }) => {
      announced.push(streamId.value);
    });
    await useCases.channels.changePublishing().execute(ownerId, { recordings: false, streams: true });
    signal(true);

    await Promise.all([syncLiveStreams.execute(), useCases.streams.syncLiveStreams()!.execute()]);
    expect((await streams.findById(stream.id))?.period.publishedAt).toEqual(start);
    expect(announced).toEqual([stream.id.value]);

    await streams.change(stream.id, (current) => current.markEnded(after(60)));
    video.sessions = [{ ...video.sessions[0]!, id: 'st-2', startedAt: after(100) }];
    await syncLiveStreams.execute();
    const next = await streams.findActiveByChannelId(stream.channelId);
    expect(next?.isOnAir).toBe(true);
    expect(announced).toEqual([stream.id.value, next!.id.value]);
  });

  it('leaves a public stream live', async () => {
    const { signal, stored, stream, streams, syncLiveStreams } = await broadcast();
    signal(true);
    await syncLiveStreams.execute();
    await streams.change(stream.id, (current) => current.publish(after(29 * 60)));

    setSystemTime(after(24 * 60 * 60));
    await syncLiveStreams.execute();

    expect((await stored()).status).toBe('live');
  });

  it('ignores the video of a channel that is not ours', async () => {
    const { streams, syncLiveStreams, video } = appTest();
    video.sessions = [
      { channelArn: 'arn:aws:ivs:eu-central-1:123456789012:channel/other', id: 'st-1', startedAt: start }
    ];

    await syncLiveStreams.execute();

    expect(await streams.findActive()).toEqual([]);
  });
});
