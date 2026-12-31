import { afterEach, describe, expect, it, setSystemTime, spyOn } from 'bun:test';

import { Stream } from '@/modules/streams/domain/entities/Stream';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { RecordingStatus } from '@/modules/streams/domain/value-objects/RecordingStatus';

import { appTest } from '../../appTestContext';
import { liveMessage } from '../../chat/application/fixtures';

const endedAt = new Date('2026-01-01T01:00:00.000Z');
const found = { durationMs: 3_600_000, key: 'ivs/v1/recording/master.m3u8' };

const wait = (seconds: number) => setSystemTime(new Date(endedAt.getTime() + seconds * 1_000));

afterEach(() => {
  setSystemTime();
});

async function endedStream() {
  const { recordings } = appTest();
  const { stream, streams, useCases } = await liveMessage();
  await streams.change(stream.id, (current) => current.markEnded(endedAt, true));
  const sync = useCases.streams.syncRecordings()!;
  return {
    recordings,
    stored: async () => {
      const stored = await streams.findById(stream.id);
      return [stored?.recordingStatus?.value, stored?.recordingKey?.value, stored?.durationMs?.value];
    },
    stream,
    streams,
    sync,
    useCases
  };
}

describe('SyncRecordings', () => {
  it('adds a recording once it is ready', async () => {
    const { recordings, stored, sync } = await endedStream();
    wait(90);
    await sync.execute();
    expect(await stored()).toEqual(['processing', undefined, undefined]);

    recordings.found = found;
    await sync.execute();
    expect(await stored()).toEqual(['ready', found.key, found.durationMs]);
  });

  it('publishes a new recording when the owner wants it, but not one of a private stream', async () => {
    const { recordings, stream, streams, sync, useCases } = await endedStream();
    const { ownerId } = (await appTest().channels.findById(stream.channelId))!;
    await useCases.channels.changePublishing().execute(ownerId, { recordings: true, streams: false });
    const hidden = Stream.create(stream.channelId, stream.title, stream.description)
      .markLive(new Date('2026-01-01T00:30:00.000Z'), new IvsStreamId('st-2'))
      .markEnded(endedAt, true);
    await streams.save(hidden);
    recordings.found = found;
    wait(90);
    await sync.execute();

    expect((await streams.findById(stream.id))?.recordingPublishedAt).toEqual(new Date());
    expect(await streams.findById(hidden.id)).toMatchObject({
      recordingPublishedAt: null,
      recordingStatus: RecordingStatus.READY
    });
  });

  it('asks for the whole recording when the stream was public from its start', async () => {
    const { recordings, stream, streams, sync } = await endedStream();
    const [startedAt, publishedAt] = [new Date('2026-01-01T00:30:00.000Z'), new Date('2026-01-01T00:40:00.000Z')];
    await streams.save(
      Stream.create(stream.channelId, stream.title, stream.description)
        .markLive(startedAt, new IvsStreamId('st-2'))
        .publish(publishedAt)
        .markEnded(endedAt, true)
    );
    const asked = spyOn(recordings, 'find');
    wait(90);
    await sync.execute();

    expect(asked).toHaveBeenCalledWith(expect.any(String), stream.period.startedAt, null);
    expect(asked).toHaveBeenCalledWith(expect.any(String), startedAt, publishedAt);
  });

  it('gives up when IVS failed or nothing appears', async () => {
    const { recordings, stored, sync } = await endedStream();
    wait(29 * 60);
    await sync.execute();
    expect((await stored())[0]).toBe('processing');

    wait(30 * 60);
    await sync.execute();
    expect((await stored())[0]).toBe('failed');

    recordings.found = found;
    await sync.execute();
    expect((await stored())[0]).toBe('failed');
  });

  it('keeps waiting when S3 does not answer', async () => {
    const { recordings, stored, sync } = await endedStream();
    spyOn(recordings, 'find').mockRejectedValue(new Error('S3 is down'));
    const errors = spyOn(console, 'error').mockImplementation(() => {});
    wait(3600);
    await sync.execute();
    errors.mockRestore();

    expect((await stored())[0]).toBe('processing');
  });

  it('does not ask S3 too early', async () => {
    const { recordings, sync } = await endedStream();
    const asked = spyOn(recordings, 'find');
    wait(30);
    await sync.execute();
    expect(asked).not.toHaveBeenCalled();
  });

  it('two instances save a recording without an error', async () => {
    const { recordings, stored, sync } = await endedStream();
    const errors = spyOn(console, 'error');
    recordings.found = found;
    wait(90);

    await Promise.all([sync.execute(), appTest().useCases.streams.syncRecordings()!.execute()]);

    expect((await stored())[0]).toBe('ready');
    expect(errors).not.toHaveBeenCalled();
  });
});
