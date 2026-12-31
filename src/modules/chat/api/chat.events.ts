import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';
import { type DomainEventName } from '@/shared/domain/events/domainEvents';
import { uuidSchema } from '@/shared/schemas/base-types';

import { chatReactions } from '../domain/repositories/IChatReaction.repository';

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
    /** Chosen by the client, so that a message sent again is saved once. */
    id: uuidSchema.optional(),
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
    author: userSummarySchema,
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

const chatReactionSchema = z.enum(chatReactions).nullable();

const chatReactionSummarySchema = z.object({
  dislikes: z.int(),
  likes: z.int(),
  own: chatReactionSchema
});

export const chatReactEventSchema = z.compile(
  z.object({
    reaction: chatReactionSchema,
    streamId: uuidSchema
  })
);

export const chatReactAckSchema = z.compile(z.union([chatReactionSummarySchema, chatErrorEventSchema]));

export const chatReactionsChangedSchema = z.compile(
  z.object({
    dislikes: z.int(),
    likes: z.int(),
    streamId: uuidSchema
  })
);

const chatPermissionsSchema = z.object({
  canBlock: z.boolean(),
  canDelete: z.boolean(),
  canRestore: z.boolean()
});

export const chatPermissionsChangedSchema = z.compile(chatPermissionsSchema.extend({ streamId: uuidSchema }));

export const chatJoinAckSchema = z.compile(
  z.union([
    chatPermissionsSchema.extend({
      blockedUntil: z.iso.datetime().nullable(),
      messages: z.array(chatMessageEventSchema),
      reactions: chatReactionSummarySchema,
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
          user: userSummarySchema,
          userId: uuidSchema
        })
      ),
      messages: z.array(
        z.object({
          author: userSummarySchema,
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
  'chat:moderation': chatModerationEventSchema,
  'chat:react': chatReactEventSchema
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
  'chat:moderation': chatModerationAckSchema,
  'chat:react': chatReactAckSchema
} as const satisfies Record<string, z.ZodType>;

/** Not the domain events themselves: those hold more than clients may see, such as the body of a deleted message. */
export const chatOutgoingEvents = {
  'chat:error': chatErrorEventSchema,
  'chat.message.sent': chatMessageEventSchema,
  'chat.message.edited': chatEditResultSchema,
  'chat.message.deleted': chatDeleteResultSchema,
  'chat.message.restored': chatMessageEventSchema,
  'chat.block.placed': chatBlockResultSchema,
  'chat.block.lifted': chatUnblockEventSchema,
  'chat.reactions.changed': chatReactionsChangedSchema,
  // Only to the user whose permissions have changed. It follows from `authorization.roles.changed`.
  'chat.permissions.changed': chatPermissionsChangedSchema
} as const satisfies Partial<Record<DomainEventName | 'chat:error' | 'chat.permissions.changed', z.ZodType>>;
