import { describe, expect, it } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { DurationMs } from '@/modules/streams/domain/value-objects/DurationMs';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { LikesCount } from '@/modules/streams/domain/value-objects/LikesCount';
import { MediaConvertJobId } from '@/modules/streams/domain/value-objects/MediaConvertJobId';
import { RecordingKey } from '@/modules/streams/domain/value-objects/RecordingKey';
import { RecordingStatus, recordingStatuses } from '@/modules/streams/domain/value-objects/RecordingStatus';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamPeriod } from '@/modules/streams/domain/value-objects/StreamPeriod';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { ThumbnailKey } from '@/modules/streams/domain/value-objects/ThumbnailKey';

const { streams, shared } = APP_CONFIG.database.limits;

const texts = [
  { type: StreamTitle, max: streams.max_title_length, code: 'stream.title.invalid' },
  { type: StreamDescription, max: streams.max_description_length, code: 'stream.description.invalid' }
];
const references = [
  { type: ThumbnailKey, max: shared.max_assets_key_length, code: 'stream.thumbnail_key.invalid' },
  { type: IvsStreamId, max: streams.max_external_ref_length, code: 'stream.ivs_stream_id.invalid' },
  { type: RecordingKey, max: streams.max_external_ref_length, code: 'stream.recording_key.invalid' },
  { type: MediaConvertJobId, max: streams.max_external_ref_length, code: 'stream.mediaconvert_job_id.invalid' }
];

describe.each([...texts, ...references])('$code', ({ type, max, code }) => {
  const invalid = expect.objectContaining({ code });

  it('trims the value and accepts it up to the column length', () => {
    expect(new type('  abc  ').value).toBe('abc');
    expect(new type(` ${'a'.repeat(max)} `).value).toHaveLength(max);
  });

  it('rejects an empty, blank or too long value', () => {
    expect(() => new type('')).toThrow(invalid);
    expect(() => new type('   ')).toThrow(invalid);
    expect(() => new type('a'.repeat(max + 1))).toThrow(invalid);
  });
});

it.each(texts)('$code is thrown for the NUL character', ({ type, code }) => {
  expect(() => new type('a\0b')).toThrow(expect.objectContaining({ code }));
});

describe('stream references', () => {
  it.each(references)('$code is thrown for whitespace inside', ({ type, code }) => {
    expect(() => new type('a b')).toThrow(expect.objectContaining({ code }));
  });
});

describe.each([
  { type: LikesCount, max: Number.MAX_SAFE_INTEGER, code: 'stream.likes_count.invalid' },
  { type: DurationMs, max: 2_147_483_647, code: 'stream.duration.invalid' }
])('$code', ({ type, max, code }) => {
  it('accepts whole numbers from zero up to what the column holds', () => {
    expect(new type(0).value).toBe(0);
    expect(new type(max).value).toBe(max);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, max + 1])('rejects %p', (value) => {
    expect(() => new type(value)).toThrow(expect.objectContaining({ code }));
  });
});

describe('RecordingStatus', () => {
  it('has one object for every status of the list', () => {
    expect(RecordingStatus.ALL.map((status) => status.value)).toEqual([...recordingStatuses]);
    expect(RecordingStatus.from('ready')).toBe(RecordingStatus.READY);
    expect(() => RecordingStatus.from('live')).toThrow(
      expect.objectContaining({ code: 'stream.recording_status.invalid' })
    );
  });
});

describe('StreamPeriod', () => {
  const start = new Date('2026-01-01T10:00:00.000Z');
  const end = new Date('2026-01-01T11:00:00.000Z');

  it('accepts a stream that has not started, is running, or has ended', () => {
    expect(StreamPeriod.create(null, null)).toMatchObject({ startedAt: null, endedAt: null });
    expect(StreamPeriod.create(start, null)).toMatchObject({ startedAt: start, endedAt: null });
    expect(StreamPeriod.create(start, end)).toMatchObject({ startedAt: start, endedAt: end });
    expect(StreamPeriod.create(start, start).endedAt).toEqual(start);
  });

  it.each([
    { startedAt: end, endedAt: start, code: 'stream.period.ended_before_start' },
    { startedAt: null, endedAt: end, code: 'stream.period.ended_without_start' },
    { startedAt: new Date('nope'), endedAt: null, code: 'stream.period.invalid' },
    { startedAt: start, endedAt: new Date('nope'), code: 'stream.period.invalid' }
  ])('rejects an impossible period with $code', ({ startedAt, endedAt, code }) => {
    expect(() => StreamPeriod.create(startedAt, endedAt)).toThrow(expect.objectContaining({ code }));
  });
});
