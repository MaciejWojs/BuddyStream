import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { changeStreamDetailsBodySchema, changeStreamDetailsParamsSchema } from '../schemas/streams.requests.schema';
import { streamPayloadSchema } from '../schemas/streams.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changeStreamDetailsRoute = createRoute({
  method: 'patch',
  path: '/{streamId}',
  tags: ['Streams'],
  summary: 'Change stream title and description',
  description: 'Works also during and after the stream. Everybody who watches it gets `stream.changed` over Socket.IO.',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: changeStreamDetailsParamsSchema,
    body: {
      description: 'New title and description',
      required: true,
      content: {
        'application/json': {
          schema: changeStreamDetailsBodySchema
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Stream changed',
      content: {
        'application/json': {
          schema: streamPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
