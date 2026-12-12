import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { createChannelRoute } from './openapi/createChannel';
import { ChannelPayload } from './schemas/channels.responses.schema';

function toChannel(channel: Channel): ChannelPayload {
  return {
    id: channel.id.value,
    ownerId: channel.ownerId.value,
    createdAt: channel.createdAt
  };
}

export function createChannelsRouter(useCases: UseCaseFactory) {
  const channelsRouter = new OpenAPIHono<ENV>({ defaultHook }).openapi(createChannelRoute, async (c) => {
    const jwtPayload = c.get('jwt-payload');
    if (!jwtPayload) {
      return c.json({ message: 'Unauthorized' as const }, 401);
    }

    const command = useCases.channels.createChannel();
    const channel = await command.execute(new UserId(jwtPayload.sub));
    return c.json(toChannel(channel), 201);
  });

  return channelsRouter;
}
