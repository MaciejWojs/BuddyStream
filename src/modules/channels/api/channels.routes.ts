import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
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

    try {
      const command = useCases.channels.createChannel();
      const channel = await command.execute(new UserId(jwtPayload.sub));
      return c.json(toChannel(channel), 201);
    } catch (error) {
      const domainError = asClientDomainError(error);
      if (domainError?.status === 409) {
        return c.json(domainError.body, 409);
      }
      console.error(error);
      return c.json({ message: 'Internal Server Error' as const }, 500);
    }
  });

  return channelsRouter;
}
