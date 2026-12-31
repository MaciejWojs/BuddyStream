import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { streamPayloadSchema } from '@/modules/streams/api/schemas/streams.responses.schema';
import { uuidSchema } from '@/shared/schemas/base-types';

import { publishingSchema } from './publishing.schema';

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
    playbackUrl: z.string().nullable().openapi({
      description:
        'HLS address for the Amazon IVS player. Present only while the stream is live, also before it is public'
    }),
    privateUntil: timestampSchema.nullable().openapi({
      description: 'When the server ends the stream and replaces the key, unless the owner publishes it before'
    }),
    publishedAt: timestampSchema.nullable().openapi({
      description: 'When everybody could start to watch it. `null` while only the owner sees it'
    }),
    startedAt: timestampSchema.nullable().openapi({
      description: 'When the video started to arrive'
    }),
    thumbnail_key: z.string().nullable(),
    thumbnail_placeholder: z.string().nullable()
  })
  .openapi('OwnStream');

const ownChannelSchema = z
  .object({
    ...channelPayloadSchema.shape,
    publishing: publishingSchema,
    updatedAt: timestampSchema.nullable().openapi({
      description: 'Changes with the stream key'
    }),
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
