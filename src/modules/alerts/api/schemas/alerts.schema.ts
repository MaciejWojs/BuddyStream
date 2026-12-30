import { z } from '@hono/zod-openapi';

import { usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';

import { alertKinds } from '../../domain/AlertKind';

export const alertsPageParamsSchema = z.compile(z.object({ username: usernameSchema }));

export const alertParamsSchema = z.compile(z.object({ kind: z.enum(alertKinds) }));

export const alertSettingsBodySchema = z.compile(
  z.object({
    enabled: z.boolean(),
    message: z
      .string()
      .openapi({ description: '`{nick}` is replaced with the name of the user', example: 'Cześć, {nick}!' })
  })
);

export const alertSettingsPayloadSchema = z.compile(
  z.array(z.object({ enabled: z.boolean(), kind: z.enum(alertKinds), message: z.string() }))
);
