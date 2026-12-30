import { z } from 'zod';

export const envSchema = z.compile(
  z
    .object({
      ACCESS_TOKEN_SECRET: z.string().min(15).max(64),
      ASSETS_URL: z.url().optional(),
      CLIENT_ORIGIN: z.url(),
      IMAGE_JOBS_QUEUE_URL: z.url(),
      IMAGE_RESULTS_QUEUE_URL: z.url(),
      IVS_RECORDING_CONFIGURATION_ARN: z.string().min(1).optional(),
      IVS_REGION: z.string().min(1).optional(),
      METRICS_PORT: z.coerce.number().int().positive().optional(),
      RECORDINGS_BUCKET: z.string().min(1).optional(),
      RECORDINGS_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
      RECORDINGS_URL: z.url().optional(),
      S3_ACCESS_KEY_ID: z.string().min(1),
      S3_BUCKET: z.string().min(1),
      S3_ENDPOINT: z.url().optional(),
      S3_REGION: z.string().min(1),
      S3_SECRET_ACCESS_KEY: z.string().min(1),
      S3_SESSION_TOKEN: z.string().min(1).optional(),
      SEED_ENABLED: z.stringbool({ falsy: ['false', '0'], truthy: ['true', '1'] }).default(false),
      STREAM_KEY_SECRET: z.hex().length(64).optional(),
      VALKEY_URL: z.url().optional()
    })
    .refine((env) => !env.IVS_REGION === !env.STREAM_KEY_SECRET, {
      error: 'IVS_REGION and STREAM_KEY_SECRET go together'
    })
    .refine(
      (env) => {
        const recordings = [env.IVS_RECORDING_CONFIGURATION_ARN, env.RECORDINGS_BUCKET, env.RECORDINGS_URL];
        return recordings.every((value) => !value) || (!!env.IVS_REGION && recordings.every(Boolean));
      },
      {
        error: 'IVS_RECORDING_CONFIGURATION_ARN, RECORDINGS_BUCKET and RECORDINGS_URL go together and need IVS_REGION'
      }
    )
);

export type APPLICATION_ENV = z.infer<typeof envSchema>;
