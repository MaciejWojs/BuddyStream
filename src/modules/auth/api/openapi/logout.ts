import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainUnauthorizedResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { refreshTokenCookieSchema } from '../schemas/auth.requests.schema';
import { logoutPayloadSchema } from '../schemas/auth.responses.schema';

const accessTokenCookieName = APP_CONFIG.http.accessTokenCookie.name;
const refreshTokenCookieName = APP_CONFIG.http.refreshTokenCookie.name;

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
          description: `Clears the ${accessTokenCookieName} and ${refreshTokenCookieName} cookies`,
          schema: {
            type: 'object',
            required: [accessTokenCookieName, refreshTokenCookieName],
            properties: {
              [accessTokenCookieName]: { type: 'string' },
              [refreshTokenCookieName]: { type: 'string' }
            }
          },
          style: 'simple',
          explode: true,
          examples: {
            cleared: {
              dataValue: {
                [accessTokenCookieName]: '; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax',
                [refreshTokenCookieName]: '; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax'
              },
              serializedValue: `${accessTokenCookieName}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax\n${refreshTokenCookieName}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`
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
