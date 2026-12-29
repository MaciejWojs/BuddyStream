import { describe, expect, it } from 'bun:test';

import { S3Client } from 'bun';

import { RecordingsS3 } from '@/shared/video/RecordingsS3';

import { startS3 } from './s3';

const arn = 'arn:aws:ivs:eu-central-1:123456789012:channel/j4tSquFH6e1F';
const startedAt = new Date('2026-01-04T09:08:01Z');

describe('RecordingsS3', () => {
  const s3 = startS3();

  /** The path and the fields come from a real recording. */
  async function save(recording: string, event: string, body: object) {
    const key = `ivs/v1/123456789012/j4tSquFH6e1F/2026/1/4/9/7/${recording}/events/recording-${event}.json`;
    await new S3Client(s3.options()).write(key, JSON.stringify(body));
  }

  it('finds the recording of a broadcast once it has finished', async () => {
    const recordings = new RecordingsS3({
      options: async () => s3.options(),
      retentionDays: 30,
      url: 'https://recordings.example'
    });
    expect(await recordings.find(arn, startedAt)).toBeNull();

    await save('another', 'started', { recording_started_at: '2026-01-04T09:07:05Z' });
    await save('right', 'started', { recording_started_at: '2026-01-04T09:07:59Z' });
    expect(await recordings.find(arn, startedAt)).toBeNull();

    await save('right', 'ended', {
      media: { hls: { duration_ms: 245_986, path: 'media/hls', playlist: 'master.m3u8' } }
    });
    expect(await recordings.find(arn, startedAt)).toEqual({
      durationMs: 245_986,
      key: 'ivs/v1/123456789012/j4tSquFH6e1F/2026/1/4/9/7/right/media/hls/master.m3u8'
    });
  });
});
