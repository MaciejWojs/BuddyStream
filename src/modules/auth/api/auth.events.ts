import { z } from 'zod';

export const authExtendEventSchema = z.compile(
  z.object({
    accessToken: z.string().min(1)
  })
);

export const authIncomingEvents = {
  'auth:extend': authExtendEventSchema
} as const satisfies Record<string, z.ZodType>;
