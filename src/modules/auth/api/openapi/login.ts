import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import {
  domainForbiddenResponse,
  domainUnauthorizedResponse,
  domainValidationResponse
} from '@/shared/api/openapi/errors/domain.openapi';

import { loginBodySchema } from '../schemas/auth.requests.schema';
import { loginPayloadSchema } from '../schemas/auth.responses.schema';

const accessTokenCookieName = APP_CONFIG.http.accessTokenCookie.name;
const refreshTokenCookieName = APP_CONFIG.http.refreshTokenCookie.name;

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
          description: `Authentication cookies: ${accessTokenCookieName} and ${refreshTokenCookieName}`,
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
            tokens: {
              dataValue: {
                [accessTokenCookieName]: '<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/',
                [refreshTokenCookieName]: '<token>; HttpOnly; Secure; SameSite=Lax; Path=/'
              },
              serializedValue: `${accessTokenCookieName}=<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/\n${refreshTokenCookieName}=<token>; HttpOnly; Secure; SameSite=Lax; Path=/`
            }
          }
        }
      }
    },
    ...domainUnauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
