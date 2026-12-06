import { z } from '@hono/zod-openapi';

import { emailSchema, usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';

export const changeUsernameBodySchema = z.compile(
  z.object({
    username: usernameSchema
  })
);

export const changeEmailBodySchema = z.compile(
  z.object({
    email: emailSchema
  })
);

export type ChangeUsernameInput = z.infer<typeof changeUsernameBodySchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailBodySchema>;
