import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainUnauthorizedResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { refreshTokenCookieSchema } from '../schemas/auth.requests.schema';
import { refreshPayloadSchema } from '../schemas/auth.responses.schema';

export const refreshRoute = createRoute({
  method: 'post',
  path: '/refresh',
  tags: ['Auth'],
  summary: 'Refresh access token',
  request: {
    cookies: refreshTokenCookieSchema
  },
  responses: {
    200: {
      description: 'Access token refreshed successfully',
      content: {
        'application/json': {
          schema: refreshPayloadSchema
        }
      },
      headers: {
        'Set-Cookie': {
          description: `Replaces the ${APP_CONFIG.http.accessTokenCookie.name} cookie`,
          schema: {
            type: 'object',
            required: [APP_CONFIG.http.accessTokenCookie.name],
            properties: {
              [APP_CONFIG.http.accessTokenCookie.name]: { type: 'string' }
            }
          },
          style: 'simple',
          explode: true,
          examples: {
            token: {
              dataValue: {
                [APP_CONFIG.http.accessTokenCookie.name]: '<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/'
              },
              serializedValue: `${APP_CONFIG.http.accessTokenCookie.name}=<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/`
            }
          }
        }
      }
    },
    ...domainUnauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
