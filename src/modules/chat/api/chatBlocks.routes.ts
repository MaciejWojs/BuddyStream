import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { ChatBlock } from '../domain/entities/ChatBlock';
import { ChatBlockDuration } from '../domain/value-objects/ChatBlockDuration';
import { chatHttpError } from './chatClientError';
import { blockChatUserRoute, listChatBlocksRoute, unblockChatUserRoute } from './openapi/chatBlocks';

function wireBlock(block: ChatBlock) {
  return {
    blockedBy: block.blockedBy.value,
    createdAt: block.createdAt.toISOString(),
    expiresAt: block.expiresAt.toISOString(),
    userId: block.userId.value
  };
}

/** Blocks belong to the channel, so they can be managed here also when it is not live. */
export function createChatBlocksRouter(useCases: UseCaseFactory) {
  return new OpenAPIHono<ENV>({ defaultHook })
    .openapi(listChatBlocksRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }
      const { channelId } = c.req.valid('param');
      const blocks = await useCases.chat.listChatBlocks().execute(new ChannelId(channelId), new UserId(jwtPayload.sub));
      return c.json({ blocks: blocks.map(wireBlock) }, 200);
    })
    .openapi(blockChatUserRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }
      const { channelId, userId } = c.req.valid('param');
      const { seconds } = c.req.valid('json');
      const block = await useCases.chat
        .blockChatUser()
        .execute(
          new ChannelId(channelId),
          new UserId(userId),
          new ChatBlockDuration(seconds),
          new UserId(jwtPayload.sub)
        );
      return c.json(wireBlock(block), 200);
    })
    .openapi(unblockChatUserRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }
      const { channelId, userId } = c.req.valid('param');
      await useCases.chat
        .unblockChatUser()
        .execute(new ChannelId(channelId), new UserId(userId), new UserId(jwtPayload.sub));
      return c.body(null, 204);
    })
    .onError((error, c) => {
      const mapped = chatHttpError(error);
      if (!mapped) {
        throw error;
      }
      return c.json(mapped.body, mapped.status);
    });
}
