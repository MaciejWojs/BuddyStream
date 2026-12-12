import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import { showRoutes } from 'hono/dev';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import authRouter from '@/modules/auth/api/auth.routes';
import followsRouter from '@/modules/follows/api/follows.routes';
import usersRouter from '@/modules/users/api/users.routes';
import { injectJwtPayload } from '@/shared/api/middleware/injectJwtPayload';
import { ENV } from '@/shared/types/HonoENV';

export function createHttpApp() {
  const app = new OpenAPIHono<ENV>().basePath('/api/v1');

  app.use('*', injectJwtPayload);

  app.get('/', (c) => {
    return c.text('Hello Hono!');
  });

  app.openAPIRegistry.registerComponent('securitySchemes', 'AccessTokenCookie', {
    type: 'apiKey',
    in: 'cookie',
    name: 'accessToken',
    description: 'JWT access token sent as an HttpOnly cookie'
  });

  app.openAPIRegistry.registerComponent('securitySchemes', 'RefreshTokenCookie', {
    type: 'apiKey',
    in: 'cookie',
    name: 'refreshToken',
    description: 'Refresh token for refreshing the access token'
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
      url: '/api/v1/docs',
      layout: 'classic',
      defaultOpenAllTags: true,
      theme: 'bluePlanet'
    })
  );

  app.route('/auth', authRouter);
  app.route('/users', usersRouter);
  app.route('/users', followsRouter);

  showRoutes(app);
  return app;
}
