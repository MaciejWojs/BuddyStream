import { createRoute } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainValidationResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { searchQuerySchema } from '../schemas/discovery.requests.schema';
import { searchPayloadSchema } from '../schemas/discovery.responses.schema';

export const searchRoute = createRoute({
  method: 'get',
  path: '/search',
  tags: ['Discovery'],
  summary: 'Search for channels and live streams',
  request: {
    query: searchQuerySchema
  },
  responses: {
    200: {
      description: 'Up to 20 channels with the most followers, and live streams',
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
