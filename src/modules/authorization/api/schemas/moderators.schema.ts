import { z } from '@hono/zod-openapi';

import { usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';
import { uuidSchema } from '@/shared/schemas/base-types';

export const addModeratorBodySchema = z.compile(z.object({ username: usernameSchema }));

export const moderatorParamsSchema = z.compile(
  z.object({
    userId: uuidSchema.openapi({
      param: { name: 'userId', in: 'path' },
      description: 'Identifier of the moderator'
    })
  })
);

export const moderatorsPayloadSchema = z.compile(z.array(userSummarySchema));
