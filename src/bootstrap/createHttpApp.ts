import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import { cors } from 'hono/cors';
import { showRoutes } from 'hono/dev';
import { HTTPException } from 'hono/http-exception';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { memoryExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { Metrics } from '@/infrastructure/metrics/Metrics';
import { createAlertsRouter, createOwnAlertsRouter } from '@/modules/alerts/api/alerts.routes';
import { createAuthRouter } from '@/modules/auth/api/auth.routes';
import { createModeratorsRouter } from '@/modules/authorization/api/moderators.routes';
import { createPermissionsRouter } from '@/modules/authorization/api/permissions.routes';
import { createChannelsRouter, createOwnChannelRouter } from '@/modules/channels/api/channels.routes';
import { createChatBlocksRouter } from '@/modules/chat/api/chatBlocks.routes';
import { createChatOverlayRouter, createOwnChatOverlayRouter } from '@/modules/chat/api/chatOverlay.routes';
import { createDiscoveryRouter } from '@/modules/discovery/api/discovery.routes';
import { createEventsRouter } from '@/modules/events/api/events.routes';
import { createFollowsRouter } from '@/modules/follows/api/follows.routes';
import { createNotificationsRouter } from '@/modules/notifications/api/notifications.routes';
import { createSettingsRouter } from '@/modules/settings/api/settings.routes';
import { createStatisticsRouter } from '@/modules/statistics/api/statistics.routes';
import { createChannelStreamsRouter, createStreamsRouter } from '@/modules/streams/api/streams.routes';
import { createSystemRouter } from '@/modules/system/api/system.routes';
import { SystemHealth } from '@/modules/system/application/SystemHealth';
import { createUsersRouter } from '@/modules/users/api/users.routes';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { detectLanguage } from '@/shared/api/middleware/detectLanguage';
import { idempotency } from '@/shared/api/middleware/idempotency';
import { injectJwtPayload } from '@/shared/api/middleware/injectJwtPayload';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';
import { ENV } from '@/shared/types/HonoENV';

export function createHttpApp(
  repositories: IRepositoryFactory,
  events: IDomainEvents,
  system = new SystemHealth(),
  store = memoryExpiringStore(),
  metrics = new Metrics()
) {
  const useCases = new UseCaseFactory(repositories, events);
  const { accessTokenCookie, basePath, refreshTokenCookie } = APP_CONFIG.http;
  const app = new OpenAPIHono<ENV>({ defaultHook }).basePath(basePath);

  app.onError((error, c) => {
    if (error instanceof HTTPException) {
      return c.json({ cause: error.cause, message: error.message }, error.status);
    }

    const domainError = asClientDomainError(error);
    if (domainError) {
      return c.json(domainError.body, domainError.status);
    }

    console.error(error);
    return c.json({ message: 'Internal Server Error' }, 500);
  });

  app.use('*', metrics.middleware);
  app.use('*', cors({ credentials: true, origin: EnvProvider.getInstance().get('CLIENT_ORIGIN') }));
  app.use('*', injectJwtPayload);
  app.use('*', detectLanguage);
  // Not for `/auth`, whose responses set cookies.
  for (const path of ['/channels/*', '/streams/*', '/users/*']) {
    app.use(path, idempotency(store));
  }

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

  const mounted = app
    .route('/', createDiscoveryRouter(useCases))
    .route('/alerts', createAlertsRouter(useCases))
    .route('/auth', createAuthRouter(useCases))
    .route('/chat', createChatOverlayRouter(useCases))
    .route('/users', createUsersRouter(useCases))
    .route('/users', createFollowsRouter(useCases))
    .route('/users', createOwnChannelRouter(useCases))
    .route('/users', createOwnAlertsRouter(useCases))
    .route('/users', createOwnChatOverlayRouter(useCases))
    .route('/users', createModeratorsRouter(useCases))
    .route('/users', createPermissionsRouter(useCases))
    .route('/users', createSettingsRouter(useCases))
    .route('/channels', createChannelsRouter(useCases))
    .route('/channels', createChannelStreamsRouter(useCases))
    .route('/channels', createChatBlocksRouter(useCases))
    .route('/streams', createStreamsRouter(useCases))
    .route('/statistics', createStatisticsRouter(useCases))
    .route('/notifications', createNotificationsRouter(useCases))
    .route('/events', createEventsRouter())
    .route('/system', createSystemRouter(system));

  showRoutes(mounted);
  return mounted;
}
