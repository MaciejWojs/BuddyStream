import { createRoute, z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';
import { languageQuerySchema } from '@/shared/api/schemas/language.schema';

import { chatOverlayParamsSchema, testChatOverlayBodySchema } from '../schemas/chatOverlay.schema';

export const chatOverlayPageRoute = createRoute({
  method: 'get',
  path: '/{username}',
  tags: ['Chat'],
  summary: 'Page with the chat of a streamer, for a browser source in OBS',
  description: 'Public, because it shows only what is meant for the picture of the stream.',
  request: {
    params: chatOverlayParamsSchema,
    query: languageQuerySchema
  },
  responses: {
    200: {
      description: 'Transparent page with the chat of whichever stream is live',
      content: { 'text/html': { schema: z.string() } }
    },
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const watchChatOverlayRoute = createRoute({
  method: 'get',
  path: '/{username}/events',
  tags: ['Chat'],
  summary: 'Server-Sent Events with the chat of a streamer',
  description: 'Starts with the recent messages. Each `chat_message` event carries ready HTML.',
  request: {
    params: chatOverlayParamsSchema,
    query: languageQuerySchema
  },
  responses: {
    200: {
      description: 'Open stream of events',
      content: { 'text/event-stream': { schema: z.string() } }
    },
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const testChatOverlayRoute = createRoute({
  method: 'post',
  path: '/me/chat-overlay/test',
  tags: ['Chat'],
  summary: 'Show a message on your page with the chat for a few seconds',
  security: [{ [APP_CONFIG.http.accessTokenCookie.scheme]: [] }],
  request: {
    cookies: accessTokenCookieSchema,
    body: { required: true, content: { 'application/json': { schema: testChatOverlayBodySchema } } }
  },
  responses: {
    204: {
      description: 'Message shown'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
