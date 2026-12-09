import { z } from 'zod';

import { uuidSchema } from '@/shared/scheamas/UUID';

export const accessTokenClaimsSchema = z.compile(
  z.object({
    exp: z.number(),
    sid: uuidSchema,
    sub: uuidSchema
  })
);
