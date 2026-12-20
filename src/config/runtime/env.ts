import { z } from 'zod';

export const envSchema = z.compile(
  z.object({
    ACCESS_TOKEN_SECRET: z.string().min(15).max(64),
    CLIENT_ORIGIN: z.url(),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_BUCKET: z.string().min(1),
    S3_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_SESSION_TOKEN: z.string().min(1).optional(),
    SEED_ENABLED: z.stringbool({ falsy: ['false', '0'], truthy: ['true', '1'] }).default(false),
    VALKEY_URL: z.url().optional()
  })
);

export type APPLICATION_ENV = z.infer<typeof envSchema>;
