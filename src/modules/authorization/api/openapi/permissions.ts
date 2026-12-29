import { createRoute, z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

export const listPermissionsRoute = createRoute({
  method: 'get',
  path: '/me/permissions',
  tags: ['Users'],
  summary: 'List what you may do on the whole platform',
  security: [{ [APP_CONFIG.http.accessTokenCookie.scheme]: [] }],
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    200: {
      description: 'Permission codes, without those that a streamer gave you',
      content: {
        'application/json': { schema: z.array(z.string()).openapi({ example: ['STREAM.END', 'USER.MANAGE'] }) }
      }
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
