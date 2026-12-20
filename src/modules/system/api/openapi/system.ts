import { createRoute, z } from '@hono/zod-openapi';

import { internalServerErrorResponse } from '@/shared/api/openapi/errors/500.openapi';

import { SystemState } from '../../application/SystemState';

const stateSchema = z.enum(SystemState);

const readinessContent = {
  'application/json': {
    schema: z.object({
      checks: z.record(z.string(), z.boolean()).openapi({ example: { database: true } }),
      state: stateSchema,
      ready: z.boolean()
    })
  }
};

export const livenessRoute = createRoute({
  method: 'get',
  path: '/health/live',
  tags: ['System'],
  summary: 'Liveness probe',
  description: 'Answers as long as the process does. It checks no dependencies, because a restart would not fix them.',
  responses: {
    200: {
      description: 'The process is alive',
      content: {
        'application/json': {
          schema: z.object({ state: stateSchema })
        }
      }
    },
    ...internalServerErrorResponse
  }
});

export const readinessRoute = createRoute({
  method: 'get',
  path: '/health/ready',
  tags: ['System'],
  summary: 'Readiness probe',
  responses: {
    200: {
      description: 'The instance accepts traffic',
      content: readinessContent
    },
    503: {
      description: 'The instance is starting, stopping or has lost a dependency',
      content: readinessContent
    },
    ...internalServerErrorResponse
  }
});

export const infoRoute = createRoute({
  method: 'get',
  path: '/info',
  tags: ['System'],
  summary: 'Name and version of the running application',
  responses: {
    200: {
      description: 'Application info',
      content: {
        'application/json': {
          schema: z.object({ name: z.string(), version: z.string() })
        }
      }
    },
    ...internalServerErrorResponse
  }
});
