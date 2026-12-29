import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import {
  domainConflictResponse,
  domainForbiddenResponse,
  domainNotFoundResponse
} from '@/shared/api/openapi/errors/domain.openapi';

import { endStreamParamsSchema } from '../schemas/streams.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const endStreamRoute = createRoute({
  method: 'post',
  path: '/{streamId}/end',
  tags: ['Streams'],
  summary: 'End a live stream',
  description:
    'Disconnects the broadcasting program. Somebody else needs `stream.end`, and then the key of the channel is replaced too, so that the program cannot connect again.',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: endStreamParamsSchema
  },
  responses: {
    204: {
      description: 'Stream ended'
    },
    ...unauthorizedResponse,
    ...domainForbiddenResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...internalServerErrorResponse
  }
});
