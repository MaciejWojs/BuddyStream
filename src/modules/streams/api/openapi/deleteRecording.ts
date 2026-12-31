import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { recordingParamsSchema } from '../schemas/streams.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const deleteRecordingRoute = createRoute({
  method: 'delete',
  path: '/{streamId}/recording',
  tags: ['Streams'],
  summary: 'Delete the recording of a stream for good',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: recordingParamsSchema
  },
  responses: {
    204: {
      description: 'Recording deleted'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...internalServerErrorResponse
  }
});
