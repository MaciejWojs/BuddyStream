import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { streamStatuses } from '@/modules/streams/domain/value-objects/StreamStatus';
import { uuidSchema } from '@/shared/scheamas/UUID';

export const streamPayloadSchema = z.compile(
  z.object({
    id: uuidSchema.openapi({
      description: 'Identifier of the stream'
    }),
    channelId: uuidSchema.openapi({
      description: 'Identifier of the channel'
    }),
    title: z.string().openapi({
      description: 'Title of the stream'
    }),
    description: z.string().openapi({
      description: 'Description of the stream'
    }),
    status: z.enum(streamStatuses).openapi({
      description: 'Status of the stream'
    }),
    createdAt: timestampSchema
  })
);

export const streamDetailsPayloadSchema = z.compile(
  z.object({
    ...streamPayloadSchema.shape,
    endedAt: timestampSchema.nullable(),
    followers: z.int().openapi({
      description: 'Followers of the owner'
    }),
    owner: z.object({
      avatar_key: z.string().nullable(),
      avatar_placeholder: z.string().nullable(),
      id: uuidSchema,
      username: z.string()
    }),
    playbackUrl: z.string().nullable().openapi({
      description: 'HLS address for the Amazon IVS player. Present only while the stream is live'
    }),
    startedAt: timestampSchema.nullable(),
    thumbnail_key: z.string().nullable(),
    thumbnail_placeholder: z.string().nullable(),
    viewers: z.int().openapi({
      description: 'Current viewers, 0 unless the stream is live'
    })
  })
);

export const streamThumbnailPayloadSchema = z.compile(
  z.object({
    thumbnail_key: z.string().openapi({
      description: 'Key of the thumbnail in the assets storage'
    }),
    thumbnail_placeholder: z.string().openapi({
      description: 'Placeholder for the thumbnail'
    })
  })
);

export type StreamPayload = z.infer<typeof streamPayloadSchema>;
export type StreamDetailsPayload = z.infer<typeof streamDetailsPayloadSchema>;
export type StreamThumbnailPayload = z.infer<typeof streamThumbnailPayloadSchema>;
