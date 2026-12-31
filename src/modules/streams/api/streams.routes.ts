import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { type GetStream } from '@/modules/streams/application/usecases/GetStream';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { wireUserSummary } from '@/modules/users/api/wireUserSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { cancelStreamRoute } from './openapi/cancelStream';
import { changeRecordingRoute } from './openapi/changeRecording';
import { changeStreamDetailsRoute } from './openapi/changeStreamDetails';
import { changeStreamThumbnailRoute } from './openapi/changeStreamThumbnail';
import { createStreamRoute } from './openapi/createStream';
import { deleteRecordingRoute } from './openapi/deleteRecording';
import { endStreamRoute } from './openapi/endStream';
import { getStreamRoute } from './openapi/getStream';
import { publishStreamRoute } from './openapi/publishStream';
import { StreamDetailsPayload, StreamPayload } from './schemas/streams.responses.schema';

export function toStream(stream: Stream): StreamPayload {
  return {
    id: stream.id.value,
    channelId: stream.channelId.value,
    title: stream.title.value,
    description: stream.description.value,
    status: stream.status.value,
    createdAt: stream.createdAt
  };
}

function toDetails({
  followers,
  owner,
  playbackUrl,
  stream,
  viewers
}: Awaited<ReturnType<GetStream['execute']>>): StreamDetailsPayload {
  return {
    ...toStream(stream),
    endedAt: stream.period.endedAt,
    followers,
    owner: wireUserSummary(owner.summarize()),
    playbackUrl: playbackUrl?.value ?? null,
    startedAt: stream.period.publishedAt,
    thumbnail_key: stream.thumbnailKey?.value ?? null,
    thumbnail_placeholder: stream.thumbnailPlaceholder,
    viewers
  };
}

export function createChannelStreamsRouter(useCases: UseCaseFactory) {
  const channelStreamsRouter = new OpenAPIHono<ENV>({ defaultHook }).openapi(createStreamRoute, async (c) => {
    const session = requireSession(c);

    const { channelId } = c.req.valid('param');
    const { title, description } = c.req.valid('json');
    const command = useCases.streams.createStream();
    const stream = await command.execute(
      new UserId(session.sub),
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
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const command = useCases.streams.cancelStream();
      await command.execute(new UserId(session.sub), new StreamId(streamId));
      return c.body(null, 204);
    })
    .openapi(changeRecordingRoute, async (c) => {
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const { public: isPublic } = c.req.valid('json');
      const command = useCases.streams.changeRecordingVisibility();
      await command.execute(new UserId(session.sub), new StreamId(streamId), isPublic);
      return c.body(null, 204);
    })
    .openapi(changeStreamDetailsRoute, async (c) => {
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const { title, description } = c.req.valid('json');
      const command = useCases.streams.changeStreamDetails();
      const stream = await command.execute(
        new UserId(session.sub),
        new StreamId(streamId),
        new StreamTitle(title),
        new StreamDescription(description)
      );
      return c.json(toStream(stream), 200);
    })
    .openapi(changeStreamThumbnailRoute, async (c) => {
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const { image } = c.req.valid('form');
      const command = useCases.streams.changeStreamThumbnail();
      await command.execute(new UserId(session.sub), new StreamId(streamId), image);
      return c.body(null, 202);
    })
    .openapi(deleteRecordingRoute, async (c) => {
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const command = useCases.streams.deleteRecording();
      await command.execute(new UserId(session.sub), new StreamId(streamId));
      return c.body(null, 204);
    })
    .openapi(endStreamRoute, async (c) => {
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const command = useCases.streams.endStream();
      await command.execute(new UserId(session.sub), new StreamId(streamId));
      return c.body(null, 204);
    })
    .openapi(getStreamRoute, async (c) => {
      const { streamId } = c.req.valid('param');
      const query = useCases.streams.getStream();
      return c.json(toDetails(await query.execute(new StreamId(streamId))), 200);
    })
    .openapi(publishStreamRoute, async (c) => {
      const session = requireSession(c);

      const { streamId } = c.req.valid('param');
      const command = useCases.streams.publishStream();
      await command.execute(new UserId(session.sub), new StreamId(streamId));
      return c.body(null, 204);
    });

  return streamsRouter;
}
