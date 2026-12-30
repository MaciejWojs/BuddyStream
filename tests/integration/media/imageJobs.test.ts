import { afterAll, beforeAll, expect, it } from 'bun:test';

import { CreateQueueCommand, SQSClient } from '@aws-sdk/client-sqs';
import { randomUUIDv7 } from 'bun';

import { SqsQueue } from '@/infrastructure/queue/SqsQueue';
import { imageFiles } from '@/shared/media/imageFiles';
import { type ImageContext, type ImageResult, imageResultSchema } from '@/shared/media/imageJobs';
import { ImageUploads } from '@/shared/media/ImageUploads';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';

import { options, request } from '../storage/s3';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
const userId = randomUUIDv7();

let jobs: SqsQueue;
let results: SqsQueue;
let worker: Bun.Subprocess;

beforeAll(async () => {
  const { accessKeyId, bucket, endpoint, region, secretAccessKey } = options();
  const sqs = new SQSClient({ credentials: { accessKeyId, secretAccessKey }, endpoint, region });
  const queue = async (QueueName: string) => (await sqs.send(new CreateQueueCommand({ QueueName }))).QueueUrl!;
  // Floci answers with its own address, which is not the one seen from outside of the container.
  const outside = (url: string) => endpoint + new URL(url).pathname;
  const jobsUrl = outside(await queue('jobs'));
  const resultsUrl = outside(await queue('results'));
  jobs = new SqsQueue(sqs, jobsUrl);
  results = new SqsQueue(sqs, resultsUrl);
  worker = Bun.spawn(['bun', 'src/index.ts'], {
    cwd: 'media-worker',
    env: {
      IMAGE_JOBS_QUEUE_URL: jobsUrl,
      PATH: process.env.PATH,
      IMAGE_RESULTS_QUEUE_URL: resultsUrl,
      S3_ACCESS_KEY_ID: accessKeyId,
      S3_BUCKET: bucket,
      S3_ENDPOINT: endpoint,
      S3_REGION: region,
      S3_SECRET_ACCESS_KEY: secretAccessKey
    },
    stderr: 'inherit',
    stdout: 'ignore'
  });
});

afterAll(async () => {
  worker?.kill();
  await worker?.exited;
});

async function nextResult() {
  const received: ImageResult[] = [];
  while (received.length === 0) {
    await results.receive(async (body) => {
      received.push(imageResultSchema.parse(JSON.parse(body)));
    }, AbortSignal.timeout(25_000));
  }
  return received[0]!;
}

function accept(image: Blob) {
  const context: ImageContext = { kind: 'avatar', userId };
  return new ImageUploads(createMediaStorageS3(options()), { send: (job) => jobs.send(JSON.stringify(job)) }).accept(
    image,
    'avatars',
    userId,
    context
  );
}

it('gives the image to the worker, which stores all of its sizes', async () => {
  expect(await accept(new Blob([png]))).toBe(true);

  const result = await nextResult();
  expect(result).toMatchObject({ context: { kind: 'avatar', userId }, format: 'webp', status: 'done' });
  for (const file of imageFiles(result.target, 'avatars')) {
    const stored = await request(file);
    expect(stored.headers.get('content-type')).toBe('image/webp');
  }
}, 30_000);

it('hears about an image that the worker cannot read', async () => {
  // The header is right, so the backend accepts it.
  expect(await accept(new Blob([png.subarray(0, 40)]))).toBe(true);
  expect(await nextResult()).toMatchObject({ context: { kind: 'avatar', userId }, status: 'failed' });
}, 30_000);
