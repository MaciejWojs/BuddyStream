import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { streamPayloadSchema } from '@/modules/streams/api/schemas/streams.responses.schema';
import { uuidSchema } from '@/shared/scheamas/UUID';

export const channelPayloadSchema = z.compile(
  z
    .object({
      id: uuidSchema.openapi({
        description: 'Identifier of the channel'
      }),
      ownerId: uuidSchema.openapi({
        description: 'Identifier of the channel owner'
      }),
      createdAt: timestampSchema
    })
    .openapi('Channel')
);

export type ChannelPayload = z.infer<typeof channelPayloadSchema>;

const ownStreamPayloadSchema = z
  .object({
    ...streamPayloadSchema.shape,
    startedAt: timestampSchema.nullable(),
    thumbnail_key: z.string().nullable(),
    thumbnail_placeholder: z.string().nullable()
  })
  .openapi('OwnStream');

const ownChannelSchema = z
  .object({
    ...channelPayloadSchema.shape,
    stream: z.union([ownStreamPayloadSchema, z.null()]).openapi({
      description: 'The stream that is ready or live'
    })
  })
  .openapi('OwnChannel');

export const ownChannelPayloadSchema = z.compile(z.union([ownChannelSchema, z.null()]));

export const channelIngestPayloadSchema = z.compile(
  z
    .object({
      server: z.string().openapi({
        description: 'RTMPS address for OBS'
      }),
      streamKey: z.string().openapi({
        description: 'Secret key. Whoever has it can broadcast on the channel'
      })
    })
    .openapi('ChannelIngest')
);
