import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { mePayloadSchema } from '@/modules/auth/api/schemas/auth.responses.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import {
  domainConflictResponse,
  domainNotFoundResponse,
  domainValidationResponse
} from '@/shared/api/openapi/errors/domain.openapi';

import { changeUsernameBodySchema } from '../schemas/users.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changeUsernameRoute = createRoute({
  method: 'patch',
  path: '/me/username',
  tags: ['Users'],
  summary: 'Change username',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    body: {
      description: 'New username',
      required: true,
      content: {
        'application/json': {
          schema: changeUsernameBodySchema
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Username changed',
      content: {
        'application/json': {
          schema: mePayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
