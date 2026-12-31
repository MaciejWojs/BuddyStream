import { createRoute } from '@hono/zod-openapi';

import { getStreamParamsSchema } from '@/modules/streams/api/schemas/streams.requests.schema';
import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';
import { domainNotFoundResponse } from '@/shared/api/openapi/errors/domain.openapi';

import { recordingDetailsPayloadSchema } from '../schemas/discovery.responses.schema';

export const getRecordingRoute = createRoute({
  method: 'get',
  path: '/recordings/{streamId}',
  tags: ['Discovery'],
  summary: 'Get the recording of a stream',
  description: 'Only its owner gets a private one.',
  request: {
    params: getStreamParamsSchema
  },
  responses: {
    200: {
      description: 'Recording',
      content: {
        'application/json': {
          schema: recordingDetailsPayloadSchema
        }
      }
    },
    ...domainNotFoundResponse,
    ...internalServerErrorResponse
  }
});
