import { afterEach, beforeEach, describe, expect, it, setSystemTime } from 'bun:test';

import { randomUUIDv7 } from 'bun';

import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { ThumbnailKey } from '@/modules/streams/domain/value-objects/ThumbnailKey';
import { StreamMapper } from '@/modules/streams/infrastructure/mappers/Stream.mapper';

const now = new Date('2026-01-02T00:00:00.000Z');
const startedAt = new Date('2026-01-01T10:00:00.000Z');

const row = {
  id: randomUUIDv7(),
  channel_id: randomUUIDv7(),
  title: 'Wieczór',
  description: 'Rozmowa',
  status: 'ready' as const,
  thumbnail_key: 'thumbnails/old.webp',
  thumbnail_placeholder: 'old',
  likes_count: 3,
  ivs_stream_id: null,
  recording_key: 'recordings/1',
  recording_status: 'processing' as const,
  duration_ms: 1_000,
  mediaconvert_job_id: 'job-1',
  started_at: null,
  published_at: null,
  recording_published_at: null,
  ended_at: null,
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  updated_at: null
};

beforeEach(() => {
  setSystemTime(now);
});

afterEach(() => {
  setSystemTime();
});

describe('Stream', () => {
  it('goes live and changes nothing but the status, the IVS stream and the start', () => {
    const ready = StreamMapper.toDomain(row);

    const live = ready.markLive(startedAt, new IvsStreamId('st-1'));

    expect(StreamMapper.toPersistence(live)).toEqual({
      ...row,
      status: 'live',
      ivs_stream_id: 'st-1',
      started_at: startedAt,
      updated_at: now
    });
    expect(StreamMapper.toPersistence(ready)).toEqual(row);
  });

  it.each(['live', 'ended'] as const)('does not go live from %s', (status) => {
    const stream = StreamMapper.toDomain({ ...row, status });

    expect(() => stream.markLive(startedAt, new IvsStreamId('st-1'))).toThrow(
      expect.objectContaining({ code: 'stream.status.not_ready' })
    );
  });

  it('ends and changes nothing but the status and the end', () => {
    const live = { ...row, started_at: startedAt, status: 'live' as const };
    const endedAt = new Date('2026-01-01T11:00:00.000Z');

    const ended = StreamMapper.toDomain(live).markEnded(endedAt);

    expect(StreamMapper.toPersistence(ended)).toEqual({ ...live, ended_at: endedAt, status: 'ended', updated_at: now });
  });

  it('never ends before its start', () => {
    const live = StreamMapper.toDomain({ ...row, started_at: startedAt, status: 'live' });

    expect(live.markEnded(new Date('2026-01-01T09:59:59.000Z')).period.endedAt).toEqual(startedAt);
  });

  it('never ends before it became public, even when the signal had been lost earlier', () => {
    const publishedAt = new Date('2026-01-01T10:30:00.000Z');
    const live = StreamMapper.toDomain({ ...row, started_at: startedAt, status: 'live' }).publish(publishedAt);

    expect(live.markEnded(new Date('2026-01-01T10:29:50.000Z')).period).toMatchObject({
      endedAt: publishedAt,
      publishedAt
    });
  });

  it('waits for a recording also when it never was public', () => {
    const live = StreamMapper.toDomain({ ...row, recording_status: null, started_at: startedAt, status: 'live' });

    expect(live.markEnded(now).recordingStatus).toBeNull();
    expect(live.markEnded(now, true).recordingStatus?.value).toBe('processing');
  });

  it('publishes and hides only a recording that is ready', () => {
    const ready = StreamMapper.toDomain({ ...row, recording_status: 'ready' });
    const published = ready.publishRecording(startedAt);

    expect(published.publishRecording(now).recordingPublishedAt).toEqual(startedAt);
    expect(published.hideRecording().recordingPublishedAt).toBeNull();
    expect(() => StreamMapper.toDomain(row).publishRecording(now)).toThrow(
      expect.objectContaining({ code: 'stream.recording.not_found' })
    );
  });

  it('removes a recording that is ready or has failed', () => {
    for (const recording_status of ['ready', 'failed'] as const) {
      const removed = StreamMapper.toDomain({ ...row, recording_status }).removeRecording();
      expect(removed).toMatchObject({ durationMs: null, recordingKey: null, recordingStatus: null });
    }
    expect(() => StreamMapper.toDomain(row).removeRecording()).toThrow(
      expect.objectContaining({ code: 'stream.recording.not_found' })
    );
  });

  it.each(['ready', 'ended'])('does not end from %s', (status) => {
    expect(() => StreamMapper.toDomain({ ...row, status }).markEnded(now)).toThrow(
      expect.objectContaining({ code: 'stream.status.not_live' })
    );
  });

  it('replaces the thumbnail and changes nothing else', () => {
    const changed = StreamMapper.toDomain(row).changeThumbnail(new ThumbnailKey('thumbnails/new.webp'), 'new');

    expect(StreamMapper.toPersistence(changed)).toEqual({
      ...row,
      thumbnail_key: 'thumbnails/new.webp',
      thumbnail_placeholder: 'new',
      updated_at: now
    });
  });
});
