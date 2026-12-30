import 'zod/compile';
import { z } from 'zod';

const positiveInt = z.int().positive();

const cookieSchemeSchema = z.strictObject({
  description: z.string().min(3).max(200),
  name: z.string().min(1).max(100),
  scheme: z.string().min(1).max(100)
});

export const httpSchema = z.strictObject({
  accessTokenCookie: cookieSchemeSchema,
  basePath: z.string().min(1).max(100).startsWith('/'),
  idempotency: z.strictObject({
    processing_seconds: positiveInt,
    response_seconds: positiveInt,
    store_timeout_ms: positiveInt
  }),
  refreshTokenCookie: cookieSchemeSchema,
  sse: z.strictObject({
    heartbeat_ms: positiveInt
  })
});
