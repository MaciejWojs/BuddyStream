import { z } from '@hono/zod-openapi';

import { uuidSchema } from '@/shared/scheamas/UUID';

export const userSummarySchema = z
  .object({
    avatar_key: z.string().nullable(),
    avatar_placeholder: z.string().nullable(),
    id: uuidSchema,
    username: z.string()
  })
  .openapi('UserSummary');
