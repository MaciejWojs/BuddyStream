import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';
import { uuidSchema } from '@/shared/scheamas/UUID';

export const channelSummaryPayloadSchema = z
  .object({
    followers: z.int(),
    owner: userSummarySchema
  })
  .openapi('ChannelSummary');

export const liveStreamPayloadSchema = z
  .object({
    ...channelSummaryPayloadSchema.shape,
    description: z.string(),
    id: uuidSchema,
    startedAt: timestampSchema,
    status: z.literal(StreamStatus.LIVE.value),
    thumbnail_key: z.string().nullable(),
    thumbnail_placeholder: z.string().nullable(),
    title: z.string(),
    viewers: z.int()
  })
  .openapi('LiveStream');

export const liveStreamsPayloadSchema = z.compile(z.array(liveStreamPayloadSchema));

export const channelSummariesPayloadSchema = z.compile(z.array(channelSummaryPayloadSchema));

export const channelPagePayloadSchema = z.compile(
  z
    .object({
      ...channelSummaryPayloadSchema.shape,
      // `nullable` would describe it as a stream and null at once.
      stream: z.union([liveStreamPayloadSchema, z.null()]).openapi({
        description: 'Present only while the channel is live'
      })
    })
    .openapi('ChannelPage')
);

export const searchPayloadSchema = z.compile(
  z
    .object({
      channels: z.array(channelSummaryPayloadSchema),
      streams: z.array(liveStreamPayloadSchema)
    })
    .openapi('SearchResults')
);

export type ChannelSummaryPayload = z.infer<typeof channelSummaryPayloadSchema>;
export type LiveStreamPayload = z.infer<typeof liveStreamPayloadSchema>;
