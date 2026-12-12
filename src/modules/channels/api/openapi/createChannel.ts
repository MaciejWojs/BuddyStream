import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainConflictResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { channelPayloadSchema } from '../schemas/channels.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const createChannelRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Channels'],
  summary: 'Create channel',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    201: {
      description: 'Channel created',
      content: {
        'application/json': {
          schema: channelPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainConflictResponse,
    ...internalServerErrorResponse
  }
});
