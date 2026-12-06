import { createRoute } from '@hono/zod-openapi';

import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { followParamsSchema } from '../schemas/follows.requests.schema';

export const unfollowUserRoute = createRoute({
  method: 'delete',
  path: '/{userId}/follow',
  tags: ['Follows'],
  summary: 'Unfollow user',
  security: [
    {
      AccessTokenCookie: []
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
