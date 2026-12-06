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

export const changeAvatarBodySchema = z.compile(
  z.object({
    image: z.file().openapi({
      type: 'string',
      format: 'binary',
      description: 'Avatar image'
    })
  })
);

export type ChangeUsernameInput = z.infer<typeof changeUsernameBodySchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailBodySchema>;
export type ChangeAvatarInput = z.infer<typeof changeAvatarBodySchema>;
