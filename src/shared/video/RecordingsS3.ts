import { S3Client, type S3Options } from 'bun';
import { z } from 'zod';

import { type IRecordings } from './IRecordings';

const MINUTE_MS = 60_000;
// IVS starts to record about 2 s before the start of the broadcast that it reports. The next broadcast of the same
// channel starts at least 30 s later, because only then the previous one has ended.
const MAX_START_DIFFERENCE_MS = 15_000;

const startedSchema = z.object({ recording_started_at: z.coerce.date() });

const endedSchema = z.compile(
  z.object({
    media: z.object({ hls: z.object({ duration_ms: z.int(), path: z.string(), playlist: z.string() }) })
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
 */
export class RecordingsS3 implements IRecordings {
  readonly retentionDays: number;

  constructor(private readonly config: Config) {
    this.retentionDays = config.retentionDays;
  }

  async find(channelArn: string, startedAt: Date) {
    const bucket = new S3Client(await this.config.options());
    for (const minute of [startedAt, new Date(startedAt.getTime() - MINUTE_MS)]) {
      const { commonPrefixes } = await bucket.list({ delimiter: '/', prefix: getPrefix(channelArn, minute) });
      for (const { prefix } of commonPrefixes ?? []) {
        const started = startedSchema.parse(await bucket.file(`${prefix}events/recording-started.json`).json());
        if (Math.abs(started.recording_started_at.getTime() - startedAt.getTime()) <= MAX_START_DIFFERENCE_MS) {
          return this.read(bucket, prefix);
        }
      }
    }
    return null;
  }

  getUrl(key: string) {
    return `${this.config.url}/${key}`;
  }

  private async read(bucket: S3Client, prefix: string) {
    const ended = bucket.file(`${prefix}events/recording-ended.json`);
    if (await ended.exists()) {
      // AWS may move the files, so the path has to come from here.
      const { hls } = endedSchema.parse(await ended.json()).media;
      return { durationMs: hls.duration_ms, key: `${prefix}${hls.path}/${hls.playlist}` };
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
