import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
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
    status: z.enum(['ready', 'live', 'ended', 'failed']).openapi({
      description: 'Status of the stream'
    }),
    createdAt: timestampSchema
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
export type StreamThumbnailPayload = z.infer<typeof streamThumbnailPayloadSchema>;
