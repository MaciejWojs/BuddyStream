import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { type WatchedStream } from '../application/withViewers';
import { type ChannelSummary } from '../domain/repositories/IDiscovery.repository';
import { getChannelPageRoute } from './openapi/getChannelPage';
import { listFollowedRoute } from './openapi/listFollowed';
import { listLiveStreamsRoute } from './openapi/listLiveStreams';
import { searchRoute } from './openapi/search';
import { ChannelSummaryPayload, LiveStreamPayload } from './schemas/discovery.responses.schema';

function toChannel({ followers, owner }: ChannelSummary): ChannelSummaryPayload {
  return {
    followers,
    owner: {
      avatar_key: owner.avatarKey,
      avatar_placeholder: owner.avatarPlaceholder,
      id: owner.id,
      username: owner.username
    }
  };
}

function toStream(stream: WatchedStream): LiveStreamPayload {
  return {
    ...toChannel(stream),
    description: stream.description,
    id: stream.id.value,
    startedAt: stream.startedAt,
    status: StreamStatus.LIVE.value,
    thumbnail_key: stream.thumbnailKey,
    thumbnail_placeholder: stream.thumbnailPlaceholder,
    title: stream.title,
    viewers: stream.viewers
  };
}

export function createDiscoveryRouter(useCases: UseCaseFactory) {
  const discoveryRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(listLiveStreamsRoute, async (c) => {
      const query = useCases.discovery.listLiveStreams();
      const streams = await query.execute();
      return c.json(streams.map(toStream), 200);
    })
    .openapi(getChannelPageRoute, async (c) => {
      const { username } = c.req.valid('param');
      const query = useCases.discovery.getChannelPage();
      const channel = await query.execute(username);
      return c.json({ ...toChannel(channel), stream: channel.stream && toStream(channel.stream) }, 200);
    })
    .openapi(listFollowedRoute, async (c) => {
      const session = requireSession(c);

      const query = useCases.discovery.listFollowed();
      const followed = await query.execute(new UserId(session.sub));
      return c.json(followed.map(toChannel), 200);
    })
    .openapi(searchRoute, async (c) => {
      const { q } = c.req.valid('query');
      const query = useCases.discovery.search();
      const { channels, streams } = await query.execute(q);
      return c.json({ channels: channels.map(toChannel), streams: streams.map(toStream) }, 200);
    });

  return discoveryRouter;
}
