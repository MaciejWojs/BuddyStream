import { createRoute } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';

import { recordingsPayloadSchema } from '../schemas/discovery.responses.schema';

export const listRecordingsRoute = createRoute({
  method: 'get',
  path: '/recordings',
  tags: ['Discovery'],
  summary: 'List the recordings',
  responses: {
    200: {
      description: 'Up to 50 recordings, the newest first',
      content: {
        'application/json': {
          schema: recordingsPayloadSchema
        }
      }
    },
    ...internalServerErrorResponse
  }
});
