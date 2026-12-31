import { z } from '@hono/zod-openapi';

import { languages } from '@/shared/language';

const settingsShape = {
  chatLarge: z.boolean(),
  chatTimes: z.boolean(),
  language: z.enum(languages),
  notifiesStreams: z.boolean()
};

/** What is left out stays as it is. */
export const changeSettingsBodySchema = z.compile(z.object(settingsShape).partial());

export const settingsPayloadSchema = z.compile(
  z
    .object({ ...settingsShape, language: settingsShape.language.nullable() })
    .openapi('UserSettings', { description: '`language` is `null` until the user chooses one' })
);
