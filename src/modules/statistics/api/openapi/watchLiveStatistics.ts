import { createRoute, z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

export const watchLiveStatisticsRoute = createRoute({
  method: 'get',
  path: '/live',
  tags: ['Statistics'],
  summary: 'Server-Sent Events with the statistics of your live stream',
  description:
    'A `statistics` event every 5 s, with `null` when you have no live stream. The server ends the response when the access token expires, so the client has to refresh it and connect again.',
  security: [
    {
      [APP_CONFIG.http.accessTokenCookie.scheme]: []
    }
  ],
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    200: {
      description: 'Open stream of events',
      content: {
        'text/event-stream': {
          schema: z.string()
        }
      }
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
