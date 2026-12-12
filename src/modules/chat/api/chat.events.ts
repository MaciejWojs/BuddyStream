import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { uuidSchema } from '@/shared/scheamas/UUID';

const MAX_MESSAGE_BODY_LENGTH = APP_CONFIG.database.limits.max_message_body_length;

export const chatJoinEventSchema = z.compile(
  z.object({
    streamId: uuidSchema
  })
);

export const chatLeaveEventSchema = z.compile(
  z.object({
    streamId: uuidSchema
  })
);

export const chatSendEventSchema = z.compile(
  z.object({
    streamId: uuidSchema,
    body: z.string().max(MAX_MESSAGE_BODY_LENGTH)
  })
);

export const messageEditEventSchema = z.compile(
  z.object({
    body: z.string().max(MAX_MESSAGE_BODY_LENGTH),
    messageId: uuidSchema,
    streamId: uuidSchema
  })
);

export const messageEditResultSchema = z.compile(
  z.object({
    body: z.string(),
    id: uuidSchema,
    streamId: uuidSchema,
    updatedAt: z.iso.datetime()
  })
);

export const chatMessageEventSchema = z.compile(
  z.object({
    authorId: uuidSchema,
    body: z.string(),
    createdAt: z.iso.datetime(),
    id: uuidSchema,
    streamId: uuidSchema
  })
);

export const chatErrorEventSchema = z.compile(
  z.object({
    code: z.string(),
    message: z.string()
  })
);

export const chatJoinAckSchema = z.compile(
  z.union([
    z.object({
      messages: z.array(chatMessageEventSchema),
      streamId: uuidSchema
    }),
    chatErrorEventSchema
  ])
);

export const chatLeaveAckSchema = z.compile(
  z.union([
    z.object({
      streamId: uuidSchema
    }),
    chatErrorEventSchema
  ])
);

export const chatSendAckSchema = z.compile(
  z.union([
    z.object({
      id: uuidSchema
    }),
    chatErrorEventSchema
  ])
);

export const messageEditAckSchema = z.compile(z.union([messageEditResultSchema, chatErrorEventSchema]));

export const chatIncomingEvents = {
  'chat:join': chatJoinEventSchema,
  'chat:leave': chatLeaveEventSchema,
  'chat:send': chatSendEventSchema,
  'message:edit': messageEditEventSchema
} as const satisfies Record<string, z.ZodType>;

export const chatAckEvents = {
  'chat:join': chatJoinAckSchema,
  'chat:leave': chatLeaveAckSchema,
  'chat:send': chatSendAckSchema,
  'message:edit': messageEditAckSchema
} as const satisfies Record<string, z.ZodType>;

export const chatOutgoingEvents = {
  'chat:error': chatErrorEventSchema,
  'chat:message': chatMessageEventSchema,
  'message:edit': messageEditResultSchema
} as const satisfies Record<string, z.ZodType>;
