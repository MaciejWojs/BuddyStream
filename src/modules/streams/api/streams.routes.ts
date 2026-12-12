import { OpenAPIHono } from '@hono/zod-openapi';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { db } from '@/infrastructure/db/client';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChannelDao } from '@/modules/channels/infrastructure/dao/Channel.dao';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { ChangeStreamThumbnail } from '@/modules/streams/application/usecases/ChangeStreamThumbnail';
import { CreateStream } from '@/modules/streams/application/usecases/CreateStream';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { StreamDao } from '@/modules/streams/infrastructure/dao/Stream.dao';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';
import { ENV } from '@/shared/types/HonoENV';

import { changeStreamThumbnailRoute } from './openapi/changeStreamThumbnail';
import { createStreamRoute } from './openapi/createStream';
import { StreamPayload, StreamThumbnailPayload } from './schemas/streams.responses.schema';

const env = EnvProvider.getInstance();

const mediaStorage = createMediaStorageS3({
  accessKeyId: env.get('S3_ACCESS_KEY_ID'),
  bucket: env.get('S3_BUCKET'),
  endpoint: env.get('S3_ENDPOINT'),
  region: env.get('S3_REGION'),
  secretAccessKey: env.get('S3_SECRET_ACCESS_KEY'),
  sessionToken: env.get('S3_SESSION_TOKEN')
});

export const channelStreamsRouter = new OpenAPIHono<ENV>();
const streamsRouter = new OpenAPIHono<ENV>();

function repositories() {
  return {
    channelRepository: new ChannelRepository(new ChannelDao(db)),
    streamRepository: new StreamRepository(new StreamDao(db))
  };
}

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

channelStreamsRouter.openapi(createStreamRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { channelId } = c.req.valid('param');
  const { title, description } = c.req.valid('json');
  try {
    const { channelRepository, streamRepository } = repositories();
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
    return c.json({ message: 'Internal Server Error' as const }, 500);
  }
});

streamsRouter.openapi(changeStreamThumbnailRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { streamId } = c.req.valid('param');
  const { image } = c.req.valid('form');
  try {
    const { channelRepository, streamRepository } = repositories();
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
    return c.json({ message: 'Internal Server Error' as const }, 500);
  }
});

export default streamsRouter;
