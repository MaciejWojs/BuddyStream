import { createRoute, z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

export const eventsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Events'],
  summary: 'Server-Sent Events of the signed-in user',
  description:
    'Events: `stream_started`, `image_processed` and `alert_queue`. The server ends the response when the access token expires, so the client has to refresh it and connect again.',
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
