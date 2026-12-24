import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { streamPayloadSchema } from '@/modules/streams/api/schemas/streams.responses.schema';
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

export const ownChannelPayloadSchema = z.compile(
  z
    .object({
      ...channelPayloadSchema.shape,
      stream: z
        .object({
          ...streamPayloadSchema.shape,
          startedAt: timestampSchema.nullable(),
          thumbnail_key: z.string().nullable(),
          thumbnail_placeholder: z.string().nullable()
        })
        .nullable()
        .openapi({
          description: 'The stream that is ready or live'
        })
    })
    .nullable()
);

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
