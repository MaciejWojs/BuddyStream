import { createRoute } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { changeSettingsBodySchema, settingsPayloadSchema } from './settings.schema';

const accessTokenCookieScheme = APP_CONFIG.http.accessTokenCookie.scheme;

export const changeSettingsRoute = createRoute({
  method: 'patch',
  path: '/me/settings',
  tags: ['Users'],
  summary: 'Change some of your settings. `GET /auth/me` returns them',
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
          schema: changeSettingsBodySchema
        }
      }
    }
  },
  responses: {
    200: {
      description: 'All settings after the change',
      content: {
        'application/json': {
          schema: settingsPayloadSchema
        }
      }
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
