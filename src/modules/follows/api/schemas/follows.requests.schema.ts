import { z } from '@hono/zod-openapi';

import { uuidSchema } from '@/shared/schemas/base-types';

export const followParamsSchema = z.compile(
  z.object({
    userId: uuidSchema.openapi({
      param: {
        name: 'userId',
        in: 'path'
      },
      description: 'Identifier of the followed user'
    })
  })
);
