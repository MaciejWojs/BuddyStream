import { z } from '@hono/zod-openapi';

import { usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';

import { alertKinds } from '../../domain/AlertKind';

export const alertsPageParamsSchema = z.compile(z.object({ username: usernameSchema }));

export const alertParamsSchema = z.compile(z.object({ kind: z.enum(alertKinds) }));
