import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const markNotificationsReadRoute = createRoute({
  method: 'put',
  path: '/read',
  tags: ['Notifications'],
  summary: 'Mark all notifications as read',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    204: {
      description: 'All of them are read'
    },
    ...unauthorizedResponse,
    ...internalServerErrorResponse
  }
});
