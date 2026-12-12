import { OpenAPIHono } from '@hono/zod-openapi';

import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChangeStreamThumbnail } from '@/modules/streams/application/usecases/ChangeStreamThumbnail';
import { CreateStream } from '@/modules/streams/application/usecases/CreateStream';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { ENV } from '@/shared/types/HonoENV';

import { changeStreamThumbnailRoute } from './openapi/changeStreamThumbnail';
import { createStreamRoute } from './openapi/createStream';
import { StreamPayload, StreamThumbnailPayload } from './schemas/streams.responses.schema';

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

function toThumbnail(stream: Stream): StreamThumbnailPayload {
  if (!stream.thumbnailKey || stream.thumbnailPlaceholder === null) {
    throw new Error('Thumbnail was not stored');
  }
  return {
    thumbnail_key: stream.thumbnailKey.value,
    thumbnail_placeholder: stream.thumbnailPlaceholder
  };
}

export function createChannelStreamsRouter(channelRepository: IChannelRepository, streamRepository: IStreamRepository) {
  return new OpenAPIHono<ENV>().openapi(createStreamRoute, async (c) => {
    const jwtPayload = c.get('jwt-payload');
    if (!jwtPayload) {
      return c.json({ message: 'Unauthorized' }, 401);
    }

    const { channelId } = c.req.valid('param');
    const { title, description } = c.req.valid('json');
    try {
      const command = new CreateStream(streamRepository, channelRepository);
      const stream = await command.execute(
        new UserId(jwtPayload.sub),
        new ChannelId(channelId),
        new StreamTitle(title),
        new StreamDescription(description)
      );
      return c.json(toStream(stream), 201);
    } catch (error) {
      const domainError = asClientDomainError(error);
      if (domainError?.status === 404) {
        return c.json(domainError.body, 404);
      }
      if (domainError?.status === 409) {
        return c.json(domainError.body, 409);
      }
      if (domainError?.status === 422) {
        return c.json(domainError.body, 422);
      }
      console.error(error);
      return c.json({ message: 'Internal Server Error' }, 500);
    }
  });
}

export function createStreamsRouter(
  channelRepository: IChannelRepository,
  streamRepository: IStreamRepository,
  mediaStorage: IMediaStorage
) {
  return new OpenAPIHono<ENV>().openapi(changeStreamThumbnailRoute, async (c) => {
    const jwtPayload = c.get('jwt-payload');
    if (!jwtPayload) {
      return c.json({ message: 'Unauthorized' }, 401);
    }

    const { streamId } = c.req.valid('param');
    const { image } = c.req.valid('form');
    try {
      const command = new ChangeStreamThumbnail(streamRepository, channelRepository, mediaStorage);
      const stream = await command.execute(new UserId(jwtPayload.sub), new StreamId(streamId), image);
      return c.json(toThumbnail(stream), 200);
    } catch (error) {
      const domainError = asClientDomainError(error);
      if (domainError?.status === 404) {
        return c.json(domainError.body, 404);
      }
      if (domainError?.status === 422) {
        return c.json(domainError.body, 422);
      }
      console.error(error);
      return c.json({ message: 'Internal Server Error' }, 500);
    }
  });
}
