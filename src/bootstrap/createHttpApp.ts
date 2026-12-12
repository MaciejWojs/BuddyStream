import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import { showRoutes } from 'hono/dev';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { db } from '@/infrastructure/db/client';
import authRouter from '@/modules/auth/api/auth.routes';
import { createChannelsRouter } from '@/modules/channels/api/channels.routes';
import { ChannelDao } from '@/modules/channels/infrastructure/dao/Channel.dao';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import followsRouter from '@/modules/follows/api/follows.routes';
import { createChannelStreamsRouter, createStreamsRouter } from '@/modules/streams/api/streams.routes';
import { StreamDao } from '@/modules/streams/infrastructure/dao/Stream.dao';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import usersRouter from '@/modules/users/api/users.routes';
import { injectJwtPayload } from '@/shared/api/middleware/injectJwtPayload';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';
import { ENV } from '@/shared/types/HonoENV';

export function createHttpApp() {
  const { accessTokenCookie, basePath, refreshTokenCookie } = APP_CONFIG.http;
  const env = EnvProvider.getInstance();
  const channelRepository = new ChannelRepository(new ChannelDao(db));
  const streamRepository = new StreamRepository(new StreamDao(db));
  const mediaStorage = createMediaStorageS3({
    accessKeyId: env.get('S3_ACCESS_KEY_ID'),
    bucket: env.get('S3_BUCKET'),
    endpoint: env.get('S3_ENDPOINT'),
    region: env.get('S3_REGION'),
    secretAccessKey: env.get('S3_SECRET_ACCESS_KEY'),
    sessionToken: env.get('S3_SESSION_TOKEN')
  });
  const app = new OpenAPIHono<ENV>().basePath(basePath);

  app.use('*', injectJwtPayload);

  app.get('/', (c) => {
    return c.text('Hello Hono!');
  });

  app.openAPIRegistry.registerComponent('securitySchemes', accessTokenCookie.scheme, {
    type: 'apiKey',
    in: 'cookie',
    name: accessTokenCookie.name,
    description: accessTokenCookie.description
  });

  app.openAPIRegistry.registerComponent('securitySchemes', refreshTokenCookie.scheme, {
    type: 'apiKey',
    in: 'cookie',
    name: refreshTokenCookie.name,
    description: refreshTokenCookie.description
  });

  app.doc31('/docs', (_c) => ({
    openapi: '3.2.0',
    info: {
      version: APP_CONFIG.core.appVersion,
      title: APP_CONFIG.core.appName,
      description: APP_CONFIG.core.appDescription
    }
  }));
  app.get(
    '/docs/scalar',
    Scalar({
      url: `${basePath}/docs`,
      layout: 'classic',
      defaultOpenAllTags: true,
      theme: 'bluePlanet'
    })
  );

  app.route('/auth', authRouter);
  app.route('/channels', createChannelsRouter(channelRepository));
  app.route('/channels', createChannelStreamsRouter(channelRepository, streamRepository));
  app.route('/streams', createStreamsRouter(channelRepository, streamRepository, mediaStorage));
  app.route('/users', usersRouter);
  app.route('/users', followsRouter);

  showRoutes(app);
  return app;
}
