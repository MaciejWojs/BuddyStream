import { S3Client, type S3Options } from 'bun';
import { z } from 'zod';

import { type IRecordings } from './IRecordings';
import { skipSegments } from './skipSegments';

const PUBLIC_PLAYLIST = 'public.m3u8';
const PLAYLIST_TYPE = 'application/vnd.apple.mpegurl';
const MINUTE_MS = 60_000;
// IVS starts to record about 2 s before the start of the broadcast that it reports. The next broadcast of the same
// channel starts at least 30 s later, because only then the previous one has ended.
const MAX_START_DIFFERENCE_MS = 15_000;

/** How many parts of a key lead to the folder of one recording. */
const RECORDING_DEPTH = 10;

const startedSchema = z.object({ recording_started_at: z.coerce.date() });

const endedSchema = z.compile(
  z.object({
    media: z.object({ hls: z.object({ path: z.string(), playlist: z.string() }) })
  })
);

type Config = {
  /** Asked before every search, because temporary credentials expire. */
  options: () => Promise<S3Options>;
  retentionDays: number;
  url: string;
};

/**
 * Reads the files that IVS leaves in the bucket:
 * `ivs/v1/<account>/<channel>/<year>/<month>/<day>/<hour>/<minute>/<recording>/events/recording-ended.json`.
 *
 * IVS records from the first video, also what only the owner could see. So next to its playlists this class writes
 * others, `public.m3u8`, that begin where the stream became public.
 */
export class RecordingsS3 implements IRecordings {
  readonly retentionDays: number;

  constructor(private readonly config: Config) {
    this.retentionDays = config.retentionDays;
  }

  async delete(key: string) {
    const bucket = new S3Client(await this.config.options());
    const prefix = `${key.split('/').slice(0, RECORDING_DEPTH).join('/')}/`;
    let more: boolean | undefined;
    do {
      const { contents = [], isTruncated } = await bucket.list({ prefix });
      await Promise.all(contents.map((file) => bucket.delete(file.key)));
      more = isTruncated;
    } while (more);
  }

  async find(channelArn: string, startedAt: Date, publishedAt: Date | null) {
    const bucket = new S3Client(await this.config.options());
    for (const minute of [startedAt, new Date(startedAt.getTime() - MINUTE_MS)]) {
      const { commonPrefixes } = await bucket.list({ delimiter: '/', prefix: getPrefix(channelArn, minute) });
      for (const { prefix } of commonPrefixes ?? []) {
        const started = startedSchema.parse(await bucket.file(`${prefix}events/recording-started.json`).json());
        const recordedFrom = started.recording_started_at.getTime();
        if (Math.abs(recordedFrom - startedAt.getTime()) <= MAX_START_DIFFERENCE_MS) {
          return this.read(bucket, prefix, publishedAt ? publishedAt.getTime() - recordedFrom : 0);
        }
      }
    }
    return null;
  }

  getUrl(key: string) {
    return `${this.config.url}/${key}`;
  }

  private async publish(bucket: S3Client, folder: string, playlist: string, privateMs: number) {
    const lines = (await bucket.file(`${folder}/${playlist}`).text()).split(/\r?\n/);
    let durationMs = 0;
    for (const [index, line] of lines.entries()) {
      // The other lines are the addresses of the qualities, such as `720p30/playlist.m3u8`.
      if (line === '' || line.startsWith('#')) {
        continue;
      }
      const quality = skipSegments(await bucket.file(`${folder}/${line}`).text(), privateMs);
      lines[index] = line.replace(/[^/]+$/, PUBLIC_PLAYLIST);
      await bucket.write(`${folder}/${lines[index]}`, quality.playlist, { type: PLAYLIST_TYPE });
      durationMs = Math.max(durationMs, quality.durationMs);
    }
    if (durationMs === 0) {
      return 'failed';
    }
    const key = `${folder}/${PUBLIC_PLAYLIST}`;
    await bucket.write(key, lines.join('\n'), { type: PLAYLIST_TYPE });
    return { durationMs, key };
  }

  private async read(bucket: S3Client, prefix: string, privateMs: number) {
    const ended = bucket.file(`${prefix}events/recording-ended.json`);
    if (await ended.exists()) {
      // AWS may move the files, so the path has to come from here.
      const { hls } = endedSchema.parse(await ended.json()).media;
      return this.publish(bucket, `${prefix}${hls.path}`, hls.playlist, privateMs);
    }
    const failed = await bucket.file(`${prefix}events/recording-failed.json`).exists();
    return failed ? 'failed' : null;
  }
}

function getPrefix(channelArn: string, minute: Date) {
  const [, , , , account, resource = ''] = channelArn.split(':');
  // Without leading zeros.
  const time = [
    minute.getUTCFullYear(),
    minute.getUTCMonth() + 1,
    minute.getUTCDate(),
    minute.getUTCHours(),
    minute.getUTCMinutes()
  ];
  return `ivs/v1/${account}/${resource.replace('channel/', '')}/${time.join('/')}/`;
}
