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
  z.array(
    z.object({
      enabled: z.boolean(),
      image_key: z.string().nullable(),
      kind: z.enum(alertKinds),
      message: z.string(),
      sound_key: z.string().nullable()
    })
  )
);

export const alertImageBodySchema = z.compile(
  z.object({
    image: z.file().openapi({ type: 'string', format: 'binary', description: 'Image or GIF up to 2 MB' })
  })
);

export const alertImagePayloadSchema = z.compile(z.object({ image_key: z.string().nullable() }));

export const alertSoundBodySchema = z.compile(
  z.object({
    sound: z.file().openapi({ type: 'string', format: 'binary', description: 'WAV, MP3 or FLAC up to 30 seconds' })
  })
);

export const alertSoundPayloadSchema = z.compile(z.object({ sound_key: z.string().nullable() }));
