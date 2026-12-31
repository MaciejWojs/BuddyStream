import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';

import { ownRecordingsPayloadSchema } from '../schemas/discovery.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const listOwnRecordingsRoute = createRoute({
  method: 'get',
  path: '/users/me/recordings',
  tags: ['Discovery'],
  summary: 'List your recordings, also the private ones',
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
      description: 'Recordings, the newest first',
      content: {
        'application/json': {
          schema: ownRecordingsPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...internalServerErrorResponse
  }
});
