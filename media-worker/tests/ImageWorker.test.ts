import { expect, it, spyOn } from 'bun:test';

import { InvalidImage } from '../src/ImageProcessor';
import { ImageWorker } from '../src/ImageWorker';
import { bucketOf } from './bucketOf';

const job = {
  context: { kind: 'avatar' },
  keepGif: false,
  maxPixels: 1,
  source: 'incoming/a',
  target: 'avatars/a',
  widths: [64]
};

/** Runs until the queue has no more messages. */
async function run(process: () => Promise<{ format: 'webp'; placeholder: string }>, bodies = [JSON.stringify(job)]) {
  const done: string[] = [];
  const sent: unknown[] = [];
  const { bucket, deleted } = bucketOf(new Uint8Array());
  const jobs = {
    delete: async (receipt: string) => void done.push(receipt),
    receive: async () => {
      const body = bodies.shift();
      if (!body) {
        worker.stop();
        return undefined;
      }
      return { body, receipt: `receipt-${bodies.length}` };
    }
  };
  const results = { send: async (body: string) => void sent.push(JSON.parse(body)) };
  const worker = new ImageWorker(jobs, results, { process }, bucket, 0);
  await worker.run();
  return { deleted, done, sent };
}

it('answers, and only then removes the job and the uploaded file', async () => {
  const { deleted, done, sent } = await run(async () => ({ format: 'webp', placeholder: 'data:' }));
  expect(sent).toEqual([
    { context: job.context, format: 'webp', placeholder: 'data:', status: 'done', target: job.target }
  ]);
  expect(done).toEqual(['receipt-0']);
  expect(deleted).toEqual([job.source]);
});

it('says that an image cannot be read, and does not try again', async () => {
  using warned = spyOn(console, 'warn').mockImplementation(() => {});
  const { deleted, done, sent } = await run(() => Promise.reject(new InvalidImage()));
  expect(sent).toEqual([{ context: job.context, status: 'failed', target: job.target }]);
  expect(done).toHaveLength(1);
  expect(deleted).toEqual([job.source]);
  expect(warned).toHaveBeenCalledTimes(1);
});

it('leaves the job in the queue after another error, and takes the next one', async () => {
  using logged = spyOn(console, 'error').mockImplementation(() => {});
  let attempts = 0;
  const process = async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new Error('S3 is down');
    }
    return { format: 'webp' as const, placeholder: 'data:' };
  };
  const { deleted, done, sent } = await run(process, [JSON.stringify(job), JSON.stringify(job)]);
  expect(sent).toHaveLength(1);
  expect(done).toEqual(['receipt-0']);
  expect(deleted).toHaveLength(1);
  expect(logged).toHaveBeenCalledTimes(1);
});
