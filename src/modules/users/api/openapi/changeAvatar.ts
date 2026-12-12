import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { mePayloadSchema } from '@/modules/auth/api/schemas/auth.responses.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { changeAvatarBodySchema } from '../schemas/users.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changeAvatarRoute = createRoute({
  method: 'put',
  path: '/me/avatar',
  tags: ['Users'],
  summary: 'Change avatar',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    body: {
      description: 'Avatar image',
      required: true,
      content: {
        'multipart/form-data': {
          schema: changeAvatarBodySchema
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Avatar changed',
      content: {
        'application/json': {
          schema: mePayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
