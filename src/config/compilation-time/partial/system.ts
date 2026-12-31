import { z } from 'zod';

const positiveInt = z.int().positive();

export const systemSchema = z.strictObject({
  health_timeout_ms: positiveInt,
  ivs_timeout_ms: positiveInt,
  shutdown_timeout_ms: positiveInt
});
