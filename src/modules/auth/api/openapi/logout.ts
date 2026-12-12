import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainUnauthorizedResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { refreshTokenCookieSchema } from '../schemas/auth.requests.schema';
import { logoutPayloadSchema } from '../schemas/auth.responses.schema';

export const logoutRoute = createRoute({
  method: 'post',
  path: '/logout',
  tags: ['Auth'],
  summary: 'Logout user',
  request: {
    cookies: refreshTokenCookieSchema
  },
  responses: {
    200: {
      description: 'User logged out successfully',
      content: {
        'application/json': {
          schema: logoutPayloadSchema
        }
      },
      headers: {
        'Set-Cookie': {
          description: `Clears the ${APP_CONFIG.http.accessTokenCookie.name} and ${APP_CONFIG.http.refreshTokenCookie.name} cookies`,
          schema: {
            type: 'object',
            required: [APP_CONFIG.http.accessTokenCookie.name, APP_CONFIG.http.refreshTokenCookie.name],
            properties: {
              [APP_CONFIG.http.accessTokenCookie.name]: { type: 'string' },
              [APP_CONFIG.http.refreshTokenCookie.name]: { type: 'string' }
            }
          },
          style: 'simple',
          explode: true,
          examples: {
            cleared: {
              dataValue: {
                [APP_CONFIG.http.accessTokenCookie.name]: '; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax',
                [APP_CONFIG.http.refreshTokenCookie.name]: '; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax'
              },
              serializedValue: `${APP_CONFIG.http.accessTokenCookie.name}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax\n${APP_CONFIG.http.refreshTokenCookie.name}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`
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
