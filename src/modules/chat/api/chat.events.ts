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

export const chatIncomingEvents = {
  'chat:join': chatJoinEventSchema,
  'chat:leave': chatLeaveEventSchema,
  'chat:send': chatSendEventSchema
} as const satisfies Record<string, z.ZodType>;

export const chatOutgoingEvents = {
  'chat:error': chatErrorEventSchema,
  'chat:message': chatMessageEventSchema
} as const satisfies Record<string, z.ZodType>;
