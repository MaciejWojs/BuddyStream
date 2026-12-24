import { createRoute } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';

import { liveStreamsPayloadSchema } from '../schemas/discovery.responses.schema';

export const listLiveStreamsRoute = createRoute({
  method: 'get',
  path: '/streams',
  tags: ['Discovery'],
  summary: 'List the live streams',
  responses: {
    200: {
      description: 'Live streams, the most watched first',
      content: {
        'application/json': {
          schema: liveStreamsPayloadSchema
        }
      }
    },
    ...internalServerErrorResponse
  }
});
