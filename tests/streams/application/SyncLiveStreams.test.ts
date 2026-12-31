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

  it('does not ask IVS when no stream is waiting', async () => {
    const { syncLiveStreams, video } = appTest();
    const asked = spyOn(video, 'findLiveSessions');

    await syncLiveStreams.execute();

    expect(asked).not.toHaveBeenCalled();
  });
});
