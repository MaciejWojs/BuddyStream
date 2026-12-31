import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainConflictResponse, domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { publishStreamParamsSchema } from '../schemas/streams.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const publishStreamRoute = createRoute({
  method: 'post',
  path: '/{streamId}/publish',
  tags: ['Streams'],
  summary: 'Show a live stream to everybody',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: publishStreamParamsSchema
  },
  responses: {
    204: {
      description: 'Stream is public'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...internalServerErrorResponse
  }
});
