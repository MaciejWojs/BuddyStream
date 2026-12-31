import { z } from 'zod';

import { uuidSchema } from '@/shared/schemas/base-types';

export const streamOutgoingEvents = {
  'stream.changed': z.compile(
    z.object({
      description: z.string(),
      streamId: uuidSchema,
      thumbnail_key: z.string().nullable(),
      thumbnail_placeholder: z.string().nullable(),
      title: z.string()
    })
  ),
  'stream.ended': z.compile(
    z.object({
      endedAt: z.iso.datetime(),
      streamId: uuidSchema
    })
  )
} as const satisfies Record<string, z.ZodType>;
