import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';

import { channelSummariesPayloadSchema } from '../schemas/discovery.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const listFollowedRoute = createRoute({
  method: 'get',
  path: '/users/me/following',
  tags: ['Discovery'],
  summary: 'List the users you follow',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    200: {
      description: 'Followed users by name',
      content: {
        'application/json': {
          schema: channelSummariesPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...internalServerErrorResponse
  }
});
