import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { followParamsSchema } from '../schemas/follows.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const unfollowUserRoute = createRoute({
  method: 'delete',
  path: '/{userId}/follow',
  tags: ['Follows'],
  summary: 'Unfollow user',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: followParamsSchema
  },
  responses: {
    204: {
      description: 'User unfollowed'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
