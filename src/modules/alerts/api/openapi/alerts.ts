import { createRoute, z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { accessTokenCookieSchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { unauthorizedResponse } from '@/shared/api/openapi/errors/401.openapi';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse, domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import {
  alertImageBodySchema,
  alertImagePayloadSchema,
  alertParamsSchema,
  alertSettingsBodySchema,
  alertSettingsPayloadSchema,
  alertSoundBodySchema,
  alertSoundPayloadSchema,
  alertsPageParamsSchema
} from '../schemas/alerts.schema';

const security = [{ [APP_CONFIG.http.accessTokenCookie.scheme]: [] }];

export const alertsPageRoute = createRoute({
  method: 'get',
  path: '/{username}',
  tags: ['Alerts'],
  summary: 'Page with the alerts of a streamer, for a browser source in OBS',
  description: 'Public, because it shows only what is meant for the picture of the stream.',
  request: {
    params: alertsPageParamsSchema
  },
  responses: {
    200: {
      description: 'Transparent page that shows the alerts one after another',
      content: { 'text/html': { schema: z.string() } }
    },
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const watchAlertsRoute = createRoute({
  method: 'get',
  path: '/{username}/events',
  tags: ['Alerts'],
  summary: 'Server-Sent Events with the alerts of a streamer',
  description: 'Each `alert` event carries ready HTML.',
  request: {
    params: alertsPageParamsSchema
  },
  responses: {
    200: {
      description: 'Open stream of events',
      content: { 'text/event-stream': { schema: z.string() } }
    },
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const testAlertRoute = createRoute({
  method: 'post',
  path: '/me/alerts/{kind}/test',
  tags: ['Alerts'],
  summary: 'Show an alert about yourself on your page with alerts',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: alertParamsSchema
  },
  responses: {
    204: {
      description: 'Alert sent'
    },
    ...unauthorizedResponse,
    ...domainNotFoundResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const listAlertSettingsRoute = createRoute({
  method: 'get',
  path: '/me/alerts',
  tags: ['Alerts'],
  summary: 'List your alerts of every kind',
  security,
  request: {
    cookies: accessTokenCookieSchema
  },
  responses: {
    200: {
      description: 'One entry for each kind, also when you have never changed it',
      content: { 'application/json': { schema: alertSettingsPayloadSchema } }
    },
    ...unauthorizedResponse,
    ...internalServerErrorResponse
  }
});

export const changeAlertSettingsRoute = createRoute({
  method: 'put',
  path: '/me/alerts/{kind}',
  tags: ['Alerts'],
  summary: 'Turn alerts of a kind on or off and change what they say',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: alertParamsSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: alertSettingsBodySchema } }
    }
  },
  responses: {
    204: {
      description: 'Alerts changed'
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const changeAlertImageRoute = createRoute({
  method: 'put',
  path: '/me/alerts/{kind}/image',
  tags: ['Alerts'],
  summary: 'Change the image of alerts of a kind',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: alertParamsSchema,
    body: {
      required: true,
      content: { 'multipart/form-data': { schema: alertImageBodySchema } }
    }
  },
  responses: {
    200: {
      description: 'Image changed. A GIF keeps its animation',
      content: { 'application/json': { schema: alertImagePayloadSchema } }
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const removeAlertImageRoute = createRoute({
  method: 'delete',
  path: '/me/alerts/{kind}/image',
  tags: ['Alerts'],
  summary: 'Remove the image of alerts of a kind',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: alertParamsSchema
  },
  responses: {
    204: {
      description: 'Image removed'
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const changeAlertSoundRoute = createRoute({
  method: 'put',
  path: '/me/alerts/{kind}/sound',
  tags: ['Alerts'],
  summary: 'Change the sound of alerts of a kind',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: alertParamsSchema,
    body: {
      required: true,
      content: { 'multipart/form-data': { schema: alertSoundBodySchema } }
    }
  },
  responses: {
    200: {
      description: 'Sound changed',
      content: { 'application/json': { schema: alertSoundPayloadSchema } }
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});

export const removeAlertSoundRoute = createRoute({
  method: 'delete',
  path: '/me/alerts/{kind}/sound',
  tags: ['Alerts'],
  summary: 'Remove the sound of alerts of a kind',
  security,
  request: {
    cookies: accessTokenCookieSchema,
    params: alertParamsSchema
  },
  responses: {
    204: {
      description: 'Sound removed'
    },
    ...unauthorizedResponse,
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
