import { createRoute } from '@hono/zod-openapi';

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
          description: 'Replaces the accessToken cookie',
          schema: {
            type: 'object',
            required: ['accessToken'],
            properties: {
              accessToken: { type: 'string' }
            }
          },
          style: 'simple',
          explode: true,
          examples: {
            token: {
              dataValue: {
                accessToken: '<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/'
              },
              serializedValue: 'accessToken=<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/'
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
