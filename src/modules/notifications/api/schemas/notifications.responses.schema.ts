import { z } from '@hono/zod-openapi';

import { timestampSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { userSummarySchema } from '@/shared/api/schemas/userSummary.schema';
import { uuidSchema } from '@/shared/schemas/base-types';

export const notificationsPayloadSchema = z.compile(
  z.array(
    z
      .object({
        isRead: z.boolean(),
        owner: userSummarySchema,
        startedAt: timestampSchema,
        streamId: uuidSchema,
        title: z.string()
      })
      .openapi('Notification')
  )
);
