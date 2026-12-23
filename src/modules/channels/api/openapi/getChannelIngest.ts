import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainConflictResponse, domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { getChannelIngestParamsSchema } from '../schemas/channels.requests.schema';
import { channelIngestPayloadSchema } from '../schemas/channels.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const getChannelIngestRoute = createRoute({
  method: 'get',
  path: '/{channelId}/ingest',
  tags: ['Channels'],
  summary: 'Get the address and the key for broadcasting',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: getChannelIngestParamsSchema
  },
  responses: {
    200: {
      description: 'Address and key for broadcasting',
      content: {
        'application/json': {
          schema: channelIngestPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...internalServerErrorResponse
  }
});
