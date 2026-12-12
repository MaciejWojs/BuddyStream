import { describe, expect, it } from 'bun:test';

import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

const startedAt = new Date('2026-01-01T00:00:00.000Z');

describe('MarkStreamLive', () => {
  it('sets live and the start time after the signal is already confirmed', async () => {
    const { streams, createChannel, createStream, markStreamLive } = appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const created = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    const live = await markStreamLive.execute(created.id, startedAt, new IvsStreamId('st-1a2b3c'));

    expect(live.status.value).toBe('live');
    expect(live.period.startedAt?.toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(live.ivsStreamId?.value).toBe('st-1a2b3c');
    expect((await streams.findById(created.id))?.status.value).toBe('live');
  });

  it('rejects a missing stream', async () => {
    const { markStreamLive } = appTest();

    await expect(markStreamLive.execute(new StreamId(), startedAt, new IvsStreamId('st-1a2b3c'))).rejects.toEqual(
      expect.objectContaining({ code: 'stream.not_found', message: 'Stream not found' })
    );
  });

  it('rejects a stream that is already live', async () => {
    const { createChannel, createStream, markStreamLive } = appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const created = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );
    await markStreamLive.execute(created.id, startedAt, new IvsStreamId('st-1a2b3c'));

    await expect(markStreamLive.execute(created.id, startedAt, new IvsStreamId('st-1a2b3c'))).rejects.toEqual(
      expect.objectContaining({ code: 'stream.status.not_ready', message: 'Stream must be ready before it goes live' })
    );
  });
});
