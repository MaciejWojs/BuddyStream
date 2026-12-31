import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { recordingStatuses } from '@/modules/streams/domain/value-objects/RecordingStatus';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';
import { uuidSchema } from '@/shared/schemas/base-types';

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

export const recordingPayloadSchema = z
  .object({
    ...channelSummaryPayloadSchema.shape,
    description: z.string(),
    durationMs: z.int(),
    id: uuidSchema.openapi({ description: 'Identifier of the stream' }),
    startedAt: timestampSchema,
    thumbnail_key: z.string().nullable(),
    thumbnail_placeholder: z.string().nullable(),
    title: z.string()
  })
  .openapi('Recording');

export const recordingsPayloadSchema = z.compile(z.array(recordingPayloadSchema));

export const ownRecordingsPayloadSchema = z.compile(
  z.array(
    recordingPayloadSchema
      .pick({ id: true, startedAt: true, thumbnail_key: true, thumbnail_placeholder: true, title: true })
      .extend({
        durationMs: z.int().nullable(),
        publishedAt: timestampSchema.nullable().openapi({ description: 'Until then only the owner sees it' }),
        status: z.enum(recordingStatuses)
      })
      .openapi('OwnRecording')
  )
);

export const recordingDetailsPayloadSchema = z.compile(
  z
    .object({
      ...recordingPayloadSchema.shape,
      playbackUrl: z.string().openapi({ description: 'HLS address for the Amazon IVS player' })
    })
    .openapi('RecordingDetails')
);

export const liveStreamsPayloadSchema = z.compile(z.array(liveStreamPayloadSchema));

export const channelSummariesPayloadSchema = z.compile(z.array(channelSummaryPayloadSchema));

export const channelPagePayloadSchema = z.compile(
  z
    .object({
      ...channelSummaryPayloadSchema.shape,
      recordings: z.array(recordingPayloadSchema),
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
      recordings: z.array(recordingPayloadSchema),
      streams: z.array(liveStreamPayloadSchema)
    })
    .openapi('SearchResults')
);

export type ChannelSummaryPayload = z.infer<typeof channelSummaryPayloadSchema>;
export type LiveStreamPayload = z.infer<typeof liveStreamPayloadSchema>;
export type RecordingPayload = z.infer<typeof recordingPayloadSchema>;
