import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import {
  domainConflictResponse,
  domainNotFoundResponse,
  domainValidationResponse
} from '@/shared/api/openapi/errors/domain.openapi';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';

import { addModeratorBodySchema, moderatorParamsSchema, moderatorsPayloadSchema } from '../schemas/moderators.schema';

const security = [{ [APP_CONFIG.http.accessTokenCookie.scheme]: [] }];

export const listModeratorsRoute = createRoute({
  method: 'get',
  path: '/me/moderators',
  tags: ['Moderators'],
  summary: 'List the moderators of your chat',
  security,
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    200: {
      description: 'Moderators by name',
      content: { 'application/json': { schema: moderatorsPayloadSchema } }
    },
    ...unauthorizedResponse,
    ...internalServerErrorResponse
  }
});

export const addModeratorRoute = createRoute({
  method: 'post',
  path: '/me/moderators',
  tags: ['Moderators'],
  summary: 'Make a user a moderator of your chat',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: addModeratorBodySchema } }
    }
  },
  responses: {
    201: {
      description: 'Moderator added',
      content: { 'application/json': { schema: userSummarySchema } }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const removeModeratorRoute = createRoute({
  method: 'delete',
  path: '/me/moderators/{userId}',
  tags: ['Moderators'],
  summary: 'Take the moderator role in your chat away',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: moderatorParamsSchema
  },
  responses: {
    204: { description: 'Moderator removed' },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
