import { z } from '@hono/zod-openapi';

import { settingsPayloadSchema } from '@/modules/settings/api/settings.schema';
import { uuidSchema } from '@/shared/schemas/base-types';

import { emailSchema, jwtSchema, timestampSchema, usernameSchema } from './auth.shared.shema';

export const registerPayloadSchema = z.compile(
  z.object({
    message: z.string()
  })
);

export const loginPayloadSchema = z.compile(
  z.object({
    message: z.string()
  })
);

export const refreshPayloadSchema = z.compile(
  z.object({
    message: z.string(),
    accessToken: jwtSchema
  })
);

export const logoutPayloadSchema = z.compile(
  z.object({
    message: z.string()
  })
);

export const mePayloadSchema = z.compile(
  z
    .object({
      id: uuidSchema.openapi({
        description: 'Unique identifier for the user'
      }),
      username: usernameSchema.openapi({
        description: 'username for the user',
        example: 'john_doe'
      }),
      email: emailSchema,

      avatar_key: z.string().nullable().openapi({
        description: 'Key of the avatar in the assets storage'
      }),
      avatar_placeholder: z.string().nullable().openapi({
        description: 'Placeholder for the avatar'
      }),
      createdAt: timestampSchema,
      updatedAt: timestampSchema.nullable()
    })
    .openapi('User')
);

/** Also with the settings, so that the client does not ask for them separately. */
export const sessionUserPayloadSchema = z.compile(
  mePayloadSchema.extend({ settings: settingsPayloadSchema }).openapi('SessionUser')
);

export type MePayload = z.infer<typeof mePayloadSchema>;
