import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainConflictResponse, domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { replaceStreamKeyParamsSchema } from '../schemas/channels.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const replaceStreamKeyRoute = createRoute({
  method: 'post',
  path: '/{channelId}/ingest/key',
  tags: ['Channels'],
  summary: 'Replace the key for broadcasting and disconnect whoever uses the old one',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: replaceStreamKeyParamsSchema
  },
  responses: {
    204: {
      description: 'Key replaced'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...internalServerErrorResponse
  }
});
