import { describe, expect, it } from 'bun:test';

import { S3Client } from 'bun';

import { RecordingsS3 } from '@/shared/video/RecordingsS3';

import { options } from './s3';

const arn = 'arn:aws:ivs:eu-central-1:123456789012:channel/j4tSquFH6e1F';
const startedAt = new Date('2026-01-04T09:08:01Z');

describe('RecordingsS3', () => {
  /** The path and the fields come from a real recording. */
  const folder = 'ivs/v1/123456789012/j4tSquFH6e1F/2026/1/4/9/7';
  const bucket = new S3Client(options());
  const save = (recording: string, event: string, body: object) =>
    bucket.write(`${folder}/${recording}/events/recording-${event}.json`, JSON.stringify(body));

  it('finds the recording of a broadcast once it has finished and cuts off its private part', async () => {
    const recordings = new RecordingsS3({
      options: async () => options(),
      retentionDays: 30,
      url: 'https://recordings.example'
    });
    const publishedAt = new Date('2026-01-04T09:08:04Z');
    expect(await recordings.find(arn, startedAt, publishedAt)).toBeNull();

    await save('another', 'started', { recording_started_at: '2026-01-04T09:07:05Z' });
    await save('right', 'started', { recording_started_at: '2026-01-04T09:07:59Z' });
    expect(await recordings.find(arn, startedAt, publishedAt)).toBeNull();

    const hls = `${folder}/right/media/hls`;
    await bucket.write(`${hls}/master.m3u8`, '#EXTM3U\n720p30/playlist.m3u8');
    await bucket.write(
      `${hls}/720p30/playlist.m3u8`,
      '#EXTM3U\n#EXTINF:6.0,\n0.ts\n#EXTINF:4.5,\n1.ts\n#EXT-X-ENDLIST'
    );
    await save('right', 'ended', {
      media: { hls: { duration_ms: 245_986, path: 'media/hls', playlist: 'master.m3u8' } }
    });
    expect(await recordings.find(arn, startedAt, publishedAt)).toEqual({
      durationMs: 4_500,
      key: `${hls}/public.m3u8`
    });
    expect(await bucket.file(`${hls}/720p30/public.m3u8`).text()).toBe('#EXTM3U\n#EXTINF:4.5,\n1.ts\n#EXT-X-ENDLIST');

    await recordings.delete(`${hls}/public.m3u8`);
    expect((await bucket.list({ prefix: `${folder}/right/` })).contents ?? []).toEqual([]);
    expect((await bucket.list({ prefix: `${folder}/another/` })).contents).toHaveLength(1);
  });
});
