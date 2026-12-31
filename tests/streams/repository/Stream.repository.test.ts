import { describe, expect, it } from 'bun:test';

import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamPeriod } from '@/modules/streams/domain/value-objects/StreamPeriod';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';

import { StreamDaoTest } from '../dao/Stream.dao.test';

function repository() {
  return new StreamRepository(new StreamDaoTest());
}

function stream(channelId: ChannelId, status: StreamStatus = StreamStatus.READY, id = new StreamId()) {
  const startedAt = status.value === 'ended' ? new Date('2026-01-01T00:00:00.000Z') : null;
  const endedAt = status.value === 'ended' ? new Date('2026-01-01T01:00:00.000Z') : null;
  return new Stream(
    id,
    channelId,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa'),
    status,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    StreamPeriod.create(startedAt, endedAt),
    new Date('2026-01-01T00:00:00.000Z'),
    null
  );
}

describe('StreamRepository', () => {
  it('returns null when the stream does not exist', async () => {
    const streams = repository();
    const channelId = new ChannelId();

    expect(await streams.findById(new StreamId())).toBeNull();
    expect(await streams.findActiveByChannelId(channelId)).toBeNull();
  });

  it('saves a ready stream and finds it as the active stream of the channel', async () => {
    const streams = repository();
    const created = stream(new ChannelId());

    await streams.save(created);

    expect((await streams.findById(created.id))?.status.value).toBe('ready');
    expect((await streams.findActiveByChannelId(created.channelId))?.id.value).toBe(created.id.value);
  });

  it('rejects a second active stream on the same channel', async () => {
    const streams = repository();
    const channelId = new ChannelId();
    await streams.save(stream(channelId));

    await expect(streams.save(stream(channelId))).rejects.toEqual(
      expect.objectContaining({ code: 'stream.already_active' })
    );
  });

  it('allows a new ready stream after the previous one has ended', async () => {
    const streams = repository();
    const channelId = new ChannelId();
    const first = stream(channelId);
    await streams.save(first);
    await streams.save(stream(channelId, StreamStatus.ENDED, first.id));

    const next = stream(channelId);
    await streams.save(next);

    expect((await streams.findActiveByChannelId(channelId))?.id.value).toBe(next.id.value);
  });
});
