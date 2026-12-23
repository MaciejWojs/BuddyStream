import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { createChannelRoute } from './openapi/createChannel';
import { getChannelIngestRoute } from './openapi/getChannelIngest';
import { replaceStreamKeyRoute } from './openapi/replaceStreamKey';
import { ChannelPayload } from './schemas/channels.responses.schema';

function toChannel(channel: Channel): ChannelPayload {
  return {
    id: channel.id.value,
    ownerId: channel.ownerId.value,
    createdAt: channel.createdAt
  };
}

export function createChannelsRouter(useCases: UseCaseFactory) {
  const channelsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(createChannelRoute, async (c) => {
      const session = requireSession(c);

      const command = useCases.channels.createChannel();
      const channel = await command.execute(new UserId(session.sub));
      return c.json(toChannel(channel), 201);
    })
    .openapi(getChannelIngestRoute, async (c) => {
      const session = requireSession(c);

      const { channelId } = c.req.valid('param');
      const query = useCases.channels.getChannelIngest();
      const ingest = await query.execute(new UserId(session.sub), new ChannelId(channelId));
      c.header('Cache-Control', 'no-store');
      return c.json(ingest, 200);
    })
    .openapi(replaceStreamKeyRoute, async (c) => {
      const session = requireSession(c);

      const { channelId } = c.req.valid('param');
      const command = useCases.channels.replaceStreamKey();
      await command.execute(new UserId(session.sub), new ChannelId(channelId));
      return c.body(null, 204);
    });

  return channelsRouter;
}
