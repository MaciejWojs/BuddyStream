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

import {
  blockChatUserBodySchema,
  chatBlockParamsSchema,
  chatBlockPayloadSchema,
  chatBlocksParamsSchema,
  chatBlocksPayloadSchema
} from '../schemas/chatBlocks.schema';

const security = [{ [APP_CONFIG.http.accessTokenCookie.scheme]: [] }];

export const listChatBlocksRoute = createRoute({
  method: 'get',
  path: '/{channelId}/chat-blocks',
  tags: ['Chat'],
  summary: 'List the chat blocks of a channel that have not expired',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: chatBlocksParamsSchema
  },
  responses: {
    200: {
      description: 'Blocks, the soonest to expire first',
      content: { 'application/json': { schema: chatBlocksPayloadSchema } }
    },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const blockChatUserRoute = createRoute({
  method: 'put',
  path: '/{channelId}/chat-blocks/{userId}',
  tags: ['Chat'],
  summary: 'Block a user in the chat of a channel, replacing their previous block',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: chatBlockParamsSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: blockChatUserBodySchema } }
    }
  },
  responses: {
    200: {
      description: 'User blocked',
      content: { 'application/json': { schema: chatBlockPayloadSchema } }
    },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const unblockChatUserRoute = createRoute({
  method: 'delete',
  path: '/{channelId}/chat-blocks/{userId}',
  tags: ['Chat'],
  summary: 'Lift the chat block of a user; succeeds also when there was none',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: chatBlockParamsSchema
  },
  responses: {
    204: { description: 'The user is not blocked' },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
