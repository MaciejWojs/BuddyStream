import { z } from 'zod';

export const authExtendEventSchema = z.compile(
  z.object({
    accessToken: z.string().min(1)
  })
);

export const authExtendAckSchema = z.compile(
  z.union([
    z.object({
      exp: z.number()
    }),
    z.object({
      code: z.string(),
      message: z.string()
    })
  ])
);

export const authIncomingEvents = {
  'auth:extend': authExtendEventSchema
} as const satisfies Record<string, z.ZodType>;

export const authAckEvents = {
  'auth:extend': authExtendAckSchema
} as const satisfies Record<string, z.ZodType>;
