import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { accessTokenCookieSchema } from '../schemas/auth.requests.schema';
import { sessionUserPayloadSchema } from '../schemas/auth.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const meRoute = createRoute({
  method: 'get',
  path: '/me',
  tags: ['Auth'],
  summary: 'Get authenticated user info',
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
      description: 'Authenticated user information retrieved successfully',
      content: {
        'application/json': {
          schema: sessionUserPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
