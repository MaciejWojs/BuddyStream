import 'zod/compile';

import { SQSClient } from '@aws-sdk/client-sqs';
import { S3Client } from 'bun';

import { config } from './config';
import { ImageProcessor } from './ImageProcessor';
import { ImageWorker } from './ImageWorker';
import { SqsQueue } from './SqsQueue';

const bucket = new S3Client(config.s3);
const sqs = new SQSClient(config.sqs);
const worker = new ImageWorker(
  new SqsQueue(sqs, config.queues.jobsUrl),
  new SqsQueue(sqs, config.queues.resultsUrl),
  new ImageProcessor(bucket),
  bucket,
  config.retryMs
);

process.once('SIGINT', () => worker.stop());
process.once('SIGTERM', () => worker.stop());

console.log('Waiting for images');
await worker.run();
