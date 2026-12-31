import { z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';

export const chatOverlayParamsSchema = z.compile(z.object({ username: usernameSchema }));

export const testChatOverlayBodySchema = z.compile(
  z.object({
    body: z
      .string()
      .max(APP_CONFIG.database.limits.max_message_body_length)
      .openapi({ description: 'What the message says', example: 'Tak wygląda wiadomość na czacie.' })
  })
);
