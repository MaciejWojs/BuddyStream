import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import {
  domainConflictResponse,
  domainForbiddenResponse,
  domainNotFoundResponse,
  domainValidationResponse
} from '@/shared/api/openapi/errors/domain.openapi';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';

import {
  blockedUserParamsSchema,
  blockedUsersPayloadSchema,
  blockUserBodySchema
} from '../schemas/blockedUsers.schema';

const security = [{ [APP_CONFIG.http.accessTokenCookie.scheme]: [] }];

export const listBlockedUsersRoute = createRoute({
  method: 'get',
  path: '/blocked',
  tags: ['Users'],
  summary: 'List the blocked accounts',
  security,
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    200: {
      description: 'The last blocked first',
      content: { 'application/json': { schema: blockedUsersPayloadSchema } }
    },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...internalServerErrorResponse
  }
});

export const blockUserRoute = createRoute({
  method: 'post',
  path: '/blocked',
  tags: ['Users'],
  summary: 'Block an account',
  description: 'Signs the user out everywhere, ends their stream and replaces its key. Needs `user.manage`.',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: blockUserBodySchema } }
    }
  },
  responses: {
    200: {
      description: 'Account blocked',
      content: { 'application/json': { schema: userSummarySchema } }
    },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const unblockUserRoute = createRoute({
  method: 'delete',
  path: '/blocked/{userId}',
  tags: ['Users'],
  summary: 'Unblock an account',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: blockedUserParamsSchema
  },
  responses: {
    204: { description: 'Account unblocked' },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
