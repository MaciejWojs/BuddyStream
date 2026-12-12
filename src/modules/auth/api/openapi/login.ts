import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainUnauthorizedResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { loginBodySchema } from '../schemas/auth.requests.schema';
import { loginPayloadSchema } from '../schemas/auth.responses.schema';

export const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  tags: ['Auth'],
  summary: 'Login user',
  request: {
    body: {
      description: 'User credentials to login',
      content: {
        'application/json': {
          schema: loginBodySchema
        }
      }
    }
  },
  responses: {
    200: {
      description: 'User logged in successfully',
      content: {
        'application/json': {
          schema: loginPayloadSchema
        }
      },
      headers: {
        'Set-Cookie': {
          description: `Authentication cookies: ${APP_CONFIG.http.accessTokenCookie.name} and ${APP_CONFIG.http.refreshTokenCookie.name}`,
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
            tokens: {
              dataValue: {
                [APP_CONFIG.http.accessTokenCookie.name]: '<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/',
                [APP_CONFIG.http.refreshTokenCookie.name]: '<token>; HttpOnly; Secure; SameSite=Lax; Path=/'
              },
              serializedValue: `${APP_CONFIG.http.accessTokenCookie.name}=<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/\n${APP_CONFIG.http.refreshTokenCookie.name}=<token>; HttpOnly; Secure; SameSite=Lax; Path=/`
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
