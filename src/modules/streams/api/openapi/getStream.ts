import { createRoute } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { getStreamParamsSchema } from '../schemas/streams.requests.schema';
import { streamDetailsPayloadSchema } from '../schemas/streams.responses.schema';

export const getStreamRoute = createRoute({
  method: 'get',
  path: '/{streamId}',
  tags: ['Streams'],
  summary: 'Get a stream',
  request: {
    params: getStreamParamsSchema
  },
  responses: {
    200: {
      description: 'Stream',
      content: {
        'application/json': {
          schema: streamDetailsPayloadSchema
        }
      }
    },
    ...domainNotFoundResponse,
    ...internalServerErrorResponse
  }
});
