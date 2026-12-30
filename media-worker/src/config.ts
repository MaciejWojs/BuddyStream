import { z } from 'zod';

const envSchema = z.object({
  IMAGE_JOBS_QUEUE_URL: z.url(),
  IMAGE_RESULTS_QUEUE_URL: z.url(),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_SESSION_TOKEN: z.string().min(1).optional()
});

const env = envSchema.parse(process.env);

/** The same account has the bucket and the queues. */
const account = {
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    sessionToken: env.S3_SESSION_TOKEN
  },
  region: env.S3_REGION
};

export const config = {
  queues: {
    jobsUrl: env.IMAGE_JOBS_QUEUE_URL,
    resultsUrl: env.IMAGE_RESULTS_QUEUE_URL
  },
  /** How long to wait after an error, such as no connection to SQS. */
  retryMs: 5_000,
  s3: { ...account.credentials, bucket: env.S3_BUCKET, endpoint: env.S3_ENDPOINT, region: account.region },
  // The address of a queue says also where its SQS is.
  sqs: { ...account, endpoint: new URL(env.IMAGE_JOBS_QUEUE_URL).origin }
};
