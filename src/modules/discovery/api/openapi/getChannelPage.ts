import { createRoute } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { channelPageParamsSchema } from '../schemas/discovery.requests.schema';
import { channelPagePayloadSchema } from '../schemas/discovery.responses.schema';

export const getChannelPageRoute = createRoute({
  method: 'get',
  path: '/channels/{username}',
  tags: ['Discovery'],
  summary: 'Get the page of a user',
  request: {
    params: channelPageParamsSchema
  },
  responses: {
    200: {
      description: 'User with the live stream and the newest recordings',
      content: {
        'application/json': {
          schema: channelPagePayloadSchema
        }
      }
    },
    ...domainNotFoundResponse,
    ...internalServerErrorResponse
  }
});
