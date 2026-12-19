import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type DomainEventName } from '@/shared/domain/events/domainEvents';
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

export const chatEditEventSchema = z.compile(
  z.object({
    body: z.string().max(MAX_MESSAGE_BODY_LENGTH),
    messageId: uuidSchema,
    streamId: uuidSchema
  })
);

export const chatEditResultSchema = z.compile(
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
      blockedUntil: z.iso.datetime().nullable(),
      canModerate: z.boolean(),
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

export const chatEditAckSchema = z.compile(z.union([chatEditResultSchema, chatErrorEventSchema]));

export const chatDeleteEventSchema = z.compile(
  z.object({
    messageId: uuidSchema,
    streamId: uuidSchema
  })
);

export const chatDeleteResultSchema = z.compile(
  z.object({
    deletedAt: z.iso.datetime(),
    id: uuidSchema,
    streamId: uuidSchema
  })
);

export const chatDeleteAckSchema = z.compile(z.union([chatDeleteResultSchema, chatErrorEventSchema]));

export const chatRestoreEventSchema = z.compile(
  z.object({
    messageId: uuidSchema,
    streamId: uuidSchema
  })
);

export const chatRestoreAckSchema = z.compile(z.union([chatMessageEventSchema, chatErrorEventSchema]));

export const chatBlockEventSchema = z.compile(
  z.object({
    seconds: z.number(),
    streamId: uuidSchema,
    userId: uuidSchema
  })
);

export const chatBlockResultSchema = z.compile(
  z.object({
    expiresAt: z.iso.datetime(),
    streamId: uuidSchema,
    userId: uuidSchema
  })
);

export const chatBlockAckSchema = z.compile(z.union([chatBlockResultSchema, chatErrorEventSchema]));

export const chatUnblockEventSchema = z.compile(
  z.object({
    streamId: uuidSchema,
    userId: uuidSchema
  })
);

export const chatUnblockAckSchema = z.compile(z.union([chatUnblockEventSchema, chatErrorEventSchema]));

export const chatModerationEventSchema = z.compile(
  z.object({
    streamId: uuidSchema
  })
);

export const chatModerationAckSchema = z.compile(
  z.union([
    z.object({
      blocks: z.array(
        z.object({
          blockedBy: uuidSchema,
          expiresAt: z.iso.datetime(),
          userId: uuidSchema
        })
      ),
      messages: z.array(
        z.object({
          authorId: uuidSchema,
          body: z.string(),
          createdAt: z.iso.datetime(),
          deletedAt: z.iso.datetime(),
          deletedBy: uuidSchema,
          id: uuidSchema,
          streamId: uuidSchema
        })
      ),
      streamId: uuidSchema
    }),
    chatErrorEventSchema
  ])
);

export const chatIncomingEvents = {
  'chat:join': chatJoinEventSchema,
  'chat:leave': chatLeaveEventSchema,
  'chat:send': chatSendEventSchema,
  'chat:edit': chatEditEventSchema,
  'chat:delete': chatDeleteEventSchema,
  'chat:restore': chatRestoreEventSchema,
  'chat:block': chatBlockEventSchema,
  'chat:unblock': chatUnblockEventSchema,
  'chat:moderation': chatModerationEventSchema
} as const satisfies Record<string, z.ZodType>;

export const chatAckEvents = {
  'chat:join': chatJoinAckSchema,
  'chat:leave': chatLeaveAckSchema,
  'chat:send': chatSendAckSchema,
  'chat:edit': chatEditAckSchema,
  'chat:delete': chatDeleteAckSchema,
  'chat:restore': chatRestoreAckSchema,
  'chat:block': chatBlockAckSchema,
  'chat:unblock': chatUnblockAckSchema,
  'chat:moderation': chatModerationAckSchema
} as const satisfies Record<string, z.ZodType>;

/**
 * What the server tells the clients. Except for errors these are domain events under the same names, but with their own
 * schemas: a domain event holds more than clients may see, such as the body of a deleted message.
 */
export const chatOutgoingEvents = {
  'chat:error': chatErrorEventSchema,
  'chat.message.sent': chatMessageEventSchema,
  'chat.message.edited': chatEditResultSchema,
  'chat.message.deleted': chatDeleteResultSchema,
  'chat.message.restored': chatMessageEventSchema,
  'chat.block.placed': chatBlockResultSchema,
  'chat.block.lifted': chatUnblockEventSchema
} as const satisfies Partial<Record<DomainEventName | 'chat:error', z.ZodType>>;
