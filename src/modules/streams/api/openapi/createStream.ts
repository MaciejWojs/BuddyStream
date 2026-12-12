import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import {
  domainConflictResponse,
  domainNotFoundResponse,
  domainValidationResponse
} from '@/shared/api/openapi/errors/domain.openapi';

import { createStreamBodySchema, createStreamParamsSchema } from '../schemas/streams.requests.schema';
import { streamPayloadSchema } from '../schemas/streams.responses.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const createStreamRoute = createRoute({
  method: 'post',
  path: '/{channelId}/streams',
  tags: ['Streams'],
  summary: 'Create stream',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    params: createStreamParamsSchema,
    body: {
      description: 'Title and description of the stream',
      required: true,
      content: {
        'application/json': {
          schema: createStreamBodySchema
        }
      }
    }
  },
  responses: {
    201: {
      description: 'Stream created',
      content: {
        'application/json': {
          schema: streamPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainConflictResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
