import { z } from 'zod';

export const envSchema = z.compile(
  z
    .object({
      ACCESS_TOKEN_SECRET: z.string().min(15).max(64),
      CLIENT_ORIGIN: z.url(),
      IVS_REGION: z.string().min(1).optional(),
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
);

export type APPLICATION_ENV = z.infer<typeof envSchema>;
