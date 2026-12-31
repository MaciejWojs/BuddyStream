import { z } from 'zod';

import { uuidSchema } from '@/shared/schemas/base-types';

export const accessTokenClaimsSchema = z.compile(
  z.object({
    exp: z.number(),
    sid: uuidSchema,
    sub: uuidSchema
  })
);
