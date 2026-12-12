import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { changeStreamThumbnailBodySchema, changeStreamThumbnailParamsSchema } from '../schemas/streams.requests.schema';
import { streamThumbnailPayloadSchema } from '../schemas/streams.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changeStreamThumbnailRoute = createRoute({
  method: 'put',
  path: '/{streamId}/thumbnail',
  tags: ['Streams'],
  summary: 'Change stream thumbnail',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: changeStreamThumbnailParamsSchema,
    body: {
      description: 'Thumbnail image',
      required: true,
      content: {
        'multipart/form-data': {
          schema: changeStreamThumbnailBodySchema
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Thumbnail changed',
      content: {
        'application/json': {
          schema: streamThumbnailPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
