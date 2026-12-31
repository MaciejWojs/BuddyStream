import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { changePublishingBodySchema } from '../schemas/channels.requests.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changePublishingRoute = createRoute({
  method: 'put',
  path: '/me/channel/publishing',
  tags: ['Channels'],
  summary: 'Choose what everybody sees without you publishing it',
  description: 'Applies to the next stream and to the recordings that are not ready yet.',
  security: [
    {
      [accessTokenCookieScheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema,
    body: {
      required: true,
      content: {
        'application/json': {
          schema: changePublishingBodySchema
        }
      }
    }
  },
  responses: {
    204: {
      description: 'Settings changed'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
