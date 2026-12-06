import { z } from '@hono/zod-openapi';

import { usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';

export const changeUsernameBodySchema = z.compile(
  z.object({
    username: usernameSchema
  })
);

export type ChangeUsernameInput = z.infer<typeof changeUsernameBodySchema>;
