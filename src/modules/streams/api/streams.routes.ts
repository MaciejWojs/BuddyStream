import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { type GetStream } from '@/modules/streams/application/usecases/GetStream';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { cancelStreamRoute } from './openapi/cancelStream';
import { changeStreamThumbnailRoute } from './openapi/changeStreamThumbnail';
import { createStreamRoute } from './openapi/createStream';
import { getStreamRoute } from './openapi/getStream';
import { StreamDetailsPayload, StreamPayload, StreamThumbnailPayload } from './schemas/streams.responses.schema';

function toStream(stream: Stream): StreamPayload {
  return {
    id: stream.id.value,
    channelId: stream.channelId.value,
    title: stream.title.value,
    description: stream.description.value,
    status: stream.status.value,
    createdAt: stream.createdAt
  };
}

function toDetails({ owner, playbackUrl, stream }: Awaited<ReturnType<GetStream['execute']>>): StreamDetailsPayload {
  return {
    ...toStream(stream),
    endedAt: stream.period.endedAt,
    owner: {
      avatar_key: owner.avatarKey,
      avatar_placeholder: owner.avatarPlaceholder,
      id: owner.userId.value,
      username: owner.username.value
    },
    playbackUrl: playbackUrl?.value ?? null,
    startedAt: stream.period.startedAt,
    thumbnail_key: stream.thumbnailKey?.value ?? null,
    thumbnail_placeholder: stream.thumbnailPlaceholder
  };
}

function toThumbnail(stream: Stream): StreamThumbnailPayload {
  if (!stream.thumbnailKey || stream.thumbnailPlaceholder === null) {
    throw new Error('Thumbnail was not stored');
  }
  return {
    thumbnail_key: stream.thumbnailKey.value,
    thumbnail_placeholder: stream.thumbnailPlaceholder
  };
}

export function createChannelStreamsRouter(useCases: UseCaseFactory) {
  const channelStreamsRouter = new OpenAPIHono<ENV>({ defaultHook }).openapi(createStreamRoute, async (c) => {
    const jwtPayload = c.get('jwt-payload');
    if (!jwtPayload) {
      return c.json({ message: 'Unauthorized' }, 401);
    }

    const { channelId } = c.req.valid('param');
    const { title, description } = c.req.valid('json');
    const command = useCases.streams.createStream();
    const stream = await command.execute(
      new UserId(jwtPayload.sub),
      new ChannelId(channelId),
      new StreamTitle(title),
      new StreamDescription(description)
    );
    return c.json(toStream(stream), 201);
  });

  return channelStreamsRouter;
}

export function createStreamsRouter(useCases: UseCaseFactory) {
  const streamsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(cancelStreamRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' }, 401);
      }

      const { streamId } = c.req.valid('param');
      const command = useCases.streams.cancelStream();
      await command.execute(new UserId(jwtPayload.sub), new StreamId(streamId));
      return c.body(null, 204);
    })
    .openapi(changeStreamThumbnailRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' }, 401);
      }

      const { streamId } = c.req.valid('param');
      const { image } = c.req.valid('form');
      const command = useCases.streams.changeStreamThumbnail();
      const stream = await command.execute(new UserId(jwtPayload.sub), new StreamId(streamId), image);
      return c.json(toThumbnail(stream), 200);
    })
    .openapi(getStreamRoute, async (c) => {
      const { streamId } = c.req.valid('param');
      const query = useCases.streams.getStream();
      return c.json(toDetails(await query.execute(new StreamId(streamId))), 200);
    });

  return streamsRouter;
}
