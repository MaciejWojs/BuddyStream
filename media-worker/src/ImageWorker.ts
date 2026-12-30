import { setTimeout } from 'node:timers/promises';

import { type S3Client } from 'bun';

import { type ImageProcessor, InvalidImage } from './ImageProcessor';
import { type Job, jobSchema, type Result } from './messages';
import { type SqsQueue } from './SqsQueue';

/** Takes the jobs one at a time, so that the memory is enough for the largest image. */
export class ImageWorker {
  private readonly stopped = new AbortController();

  constructor(
    private readonly jobs: Pick<SqsQueue, 'delete' | 'receive'>,
    private readonly results: Pick<SqsQueue, 'send'>,
    private readonly processor: Pick<ImageProcessor, 'process'>,
    private readonly bucket: Pick<S3Client, 'delete'>,
    private readonly retryMs: number
  ) {}

  /** Settles after `stop`, when the job in progress is done. */
  async run() {
    const { signal } = this.stopped;
    while (!signal.aborted) {
      try {
        await this.next();
      } catch (error) {
        if (!signal.aborted) {
          console.error('Job failed', error);
          await setTimeout(this.retryMs, undefined, { signal }).catch(() => {});
        }
      }
    }
  }

  stop() {
    this.stopped.abort();
  }

  private async next() {
    const message = await this.jobs.receive(this.stopped.signal);
    if (!message) {
      return;
    }
    const job = jobSchema.parse(JSON.parse(message.body));
    await this.results.send(JSON.stringify(await this.process(job)));
    await this.jobs.delete(message.receipt);
    // Last, because a repeated job needs it. If this fails, the lifecycle rule of the bucket removes the file.
    await this.bucket.delete(job.source);
  }

  private async process(job: Job): Promise<Result> {
    const { context, source, target } = job;
    try {
      return { context, status: 'done', target, ...(await this.processor.process(job)) };
    } catch (error) {
      if (!(error instanceof InvalidImage)) {
        throw error;
      }
      console.warn(`${source} refused`, error.cause);
      return { context, status: 'failed', target };
    }
  }
}
