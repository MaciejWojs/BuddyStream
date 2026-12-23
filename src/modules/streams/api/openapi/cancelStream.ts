import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainConflictResponse, domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { cancelStreamParamsSchema } from '../schemas/streams.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const cancelStreamRoute = createRoute({
  method: 'delete',
  path: '/{streamId}',
  tags: ['Streams'],
  summary: 'Cancel a stream that has not started',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: cancelStreamParamsSchema
  },
  responses: {
    204: {
      description: 'Stream cancelled'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...internalServerErrorResponse
  }
});
