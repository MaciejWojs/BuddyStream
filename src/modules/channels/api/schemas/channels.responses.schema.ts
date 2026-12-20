import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { uuidSchema } from '@/shared/scheamas/UUID';

export const channelPayloadSchema = z.compile(
  z.object({
    id: uuidSchema.openapi({
      description: 'Identifier of the channel'
    }),
    ownerId: uuidSchema.openapi({
      description: 'Identifier of the channel owner'
    }),
    createdAt: timestampSchema
  })
);

export type ChannelPayload = z.infer<typeof channelPayloadSchema>;

export const channelIngestPayloadSchema = z.compile(
  z.object({
    server: z.string().openapi({
      description: 'RTMPS address for OBS'
    }),
    streamKey: z.string().openapi({
      description: 'Secret key. Whoever has it can broadcast on the channel'
    })
  })
);
