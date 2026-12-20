import { z } from 'zod';

import { uuidSchema } from '@/shared/scheamas/UUID';

export const streamOutgoingEvents = {
  'stream.ended': z.compile(
    z.object({
      endedAt: z.iso.datetime(),
      streamId: uuidSchema
    })
  )
} as const satisfies Record<string, z.ZodType>;
