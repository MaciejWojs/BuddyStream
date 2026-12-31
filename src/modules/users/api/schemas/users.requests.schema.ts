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
