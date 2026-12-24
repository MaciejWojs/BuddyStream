import { createRoute } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { searchQuerySchema } from '../schemas/discovery.requests.schema';
import { searchPayloadSchema } from '../schemas/discovery.responses.schema';

export const searchRoute = createRoute({
  method: 'get',
  path: '/search',
  tags: ['Discovery'],
  summary: 'Search for channels, live streams and recordings',
  request: {
    query: searchQuerySchema
  },
  responses: {
    200: {
      description: 'Up to 20 channels with the most followers, live streams and recordings',
      content: {
        'application/json': {
          schema: searchPayloadSchema
        }
      }
    },
    ...domainValidationResponse,
    ...internalServerErrorResponse
  }
});
