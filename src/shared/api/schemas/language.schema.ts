import { z } from '@hono/zod-openapi';

/** Read by `detectLanguage`. Any text is accepted, because an unknown language means the default one. */
export const languageQuerySchema = z.compile(
  z.object({
    lang: z
      .string()
      .optional()
      .openapi({ description: '`en` or `pl`. Without it the cookie `language` decides, and then `en`.', example: 'pl' })
  })
);
