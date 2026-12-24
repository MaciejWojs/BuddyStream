import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import { RecordingsS3 } from '@/shared/video/RecordingsS3';

const files = new Map<string, object>();

// Answers like S3: only what the search needs.
const s3 = Bun.serve({
  fetch({ url }) {
    const { pathname, searchParams } = new URL(url);
    if (searchParams.has('list-type')) {
      const prefix = searchParams.get('prefix')!;
      const folders = [...files.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((key) => prefix + key.slice(prefix.length).split('/')[0] + '/');
      const prefixes = [...new Set(folders)].map(
        (folder) => `<CommonPrefixes><Prefix>${folder}</Prefix></CommonPrefixes>`
      );
      return new Response(`<?xml version="1.0"?><ListBucketResult>${prefixes.join('')}</ListBucketResult>`);
    }
    const file = files.get(pathname.replace('/recordings/', ''));
    return file ? Response.json(file) : new Response(null, { status: 404 });
  },
  port: 0
});
afterAll(() => s3.stop(true));
beforeEach(() => files.clear());

const recordings = new RecordingsS3({
  options: async () => ({ accessKeyId: 'id', bucket: 'recordings', endpoint: s3.url.origin, secretAccessKey: 'key' }),
  retentionDays: 30,
  url: 'https://recordings.example'
});
const arn = 'arn:aws:ivs:eu-central-1:123456789012:channel/j4tSquFH6e1F';
const find = (startedAt: string) => recordings.find(arn, new Date(startedAt));

/** The path and the fields come from a real recording. */
function record(folder: string, startedAt: string, ending?: 'ended' | 'failed') {
  const prefix = `ivs/v1/123456789012/j4tSquFH6e1F/${folder}`;
  files.set(`${prefix}/events/recording-started.json`, { recording_started_at: startedAt, version: 'v1' });
  if (ending) {
    files.set(`${prefix}/events/recording-${ending}.json`, {
      media: { hls: { duration_ms: 245986, path: 'media/hls', playlist: 'master.m3u8' } },
      version: 'v1'
    });
  }
  return `${prefix}/media/hls/master.m3u8`;
}

describe('RecordingsS3', () => {
  it('finds a finished recording, also one that started in the previous minute', async () => {
    const key = record('2026/1/4/9/7/OYWOqgr8lW5q', '2026-01-04T09:07:59Z', 'ended');

    expect(await find('2026-01-04T09:08:01Z')).toEqual({ durationMs: 245986, key });
    expect(recordings.getUrl(key)).toBe(`https://recordings.example/${key}`);
  });

  it('waits for a recording that has not finished', async () => {
    expect(await find('2026-01-04T09:07:10Z')).toBeNull();

    record('2026/1/4/9/7/OYWOqgr8lW5q', '2026-01-04T09:07:08Z');
    expect(await find('2026-01-04T09:07:10Z')).toBeNull();
  });

  it('says when IVS could not record', async () => {
    record('2026/1/4/9/7/OYWOqgr8lW5q', '2026-01-04T09:07:08Z', 'failed');

    expect(await find('2026-01-04T09:07:10Z')).toBe('failed');
  });

  it('does not take the recording of a neighbouring broadcast', async () => {
    record('2026/1/4/9/7/previous', '2026-01-04T09:07:05Z', 'ended');
    expect(await find('2026-01-04T09:07:50Z')).toBeNull();

    const key = record('2026/1/4/9/7/right', '2026-01-04T09:07:48Z', 'ended');
    expect(await find('2026-01-04T09:07:50Z')).toEqual({ durationMs: 245986, key });
  });
});
