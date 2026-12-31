import { z } from '@hono/zod-openapi';

import { uuidSchema } from '@/shared/schemas/base-types';

const channelIdSchema = uuidSchema.openapi({
  param: { name: 'channelId', in: 'path' },
  description: 'Channel whose chat the blocks apply to'
});

export const chatBlocksParamsSchema = z.compile(z.object({ channelId: channelIdSchema }));

export const chatBlockParamsSchema = z.compile(
  z.object({
    channelId: channelIdSchema,
    userId: uuidSchema.openapi({
      param: { name: 'userId', in: 'path' },
      description: 'Blocked user'
    })
  })
);

// Loose on purpose: ChatBlockDuration reports a wrong length as chat.block.duration.invalid.
export const blockChatUserBodySchema = z.compile(
  z.object({
    seconds: z.number().openapi({ description: 'Length of the block in seconds, from 10 s to 14 days', example: 600 })
  })
);

export const chatBlockPayloadSchema = z
  .object({
    blockedBy: uuidSchema,
    createdAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
    userId: uuidSchema
  })
  .openapi('ChatBlock');

export const chatBlocksPayloadSchema = z.compile(z.object({ blocks: z.array(chatBlockPayloadSchema) }));
