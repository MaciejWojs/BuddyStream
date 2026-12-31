import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { changeRecordingBodySchema, recordingParamsSchema } from '../schemas/streams.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changeRecordingRoute = createRoute({
  method: 'patch',
  path: '/{streamId}/recording',
  tags: ['Streams'],
  summary: 'Show the recording of a stream to everybody or hide it',
  description: 'A new recording is private.',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: recordingParamsSchema,
    body: {
      required: true,
      content: {
        'application/json': {
          schema: changeRecordingBodySchema
        }
      }
    }
  },
  responses: {
    204: {
      description: 'Recording changed'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
