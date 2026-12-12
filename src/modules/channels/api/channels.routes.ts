import { OpenAPIHono } from '@hono/zod-openapi';

import { db } from '@/infrastructure/db/client';
import { CreateChannel } from '@/modules/channels/application/usecases/CreateChannel';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { ChannelDao } from '@/modules/channels/infrastructure/dao/Channel.dao';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { ENV } from '@/shared/types/HonoENV';

import { createChannelRoute } from './openapi/createChannel';
import { ChannelPayload } from './schemas/channels.responses.schema';

const channelsRouter = new OpenAPIHono<ENV>();

function channelRepository() {
  return new ChannelRepository(new ChannelDao(db));
}

function toChannel(channel: Channel): ChannelPayload {
  return {
    id: channel.id.value,
    ownerId: channel.ownerId.value,
    createdAt: channel.createdAt
  };
}

channelsRouter.openapi(createChannelRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  try {
    const command = new CreateChannel(channelRepository());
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

export default channelsRouter;
