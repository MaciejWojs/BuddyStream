import { z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { usernameSchema } from '@/modules/auth/api/schemas/auth.shared.shema';
import { uuidSchema } from '@/shared/schemas/base-types';

import { alertKinds } from '../../domain/AlertKind';

export const alertsPageParamsSchema = z.compile(z.object({ username: usernameSchema }));

export const alertParamsSchema = z.compile(z.object({ kind: z.enum(alertKinds) }));

export const alertSettingsBodySchema = z.compile(
  z.object({
    enabled: z.boolean(),
    message: z
      .string()
      .openapi({ description: '`{nick}` is replaced with the name of the user', example: 'Cześć, {nick}!' }),
    volume: z
      .int()
      .min(0)
      .max(APP_CONFIG.domain.limits.alerts.max_volume_percent)
      .openapi({ description: 'Of the sound, in percent' })
  })
);

export const alertSettingsPayloadSchema = z.compile(
  z.array(
    z.object({
      enabled: z.boolean(),
      image_key: z.string().nullable(),
      kind: z.enum(alertKinds),
      message: z.string(),
      sound_key: z.string().nullable(),
      volume: z.number()
    })
  )
);

export const alertImageBodySchema = z.compile(
  z.object({
    image: z.file().openapi({ type: 'string', format: 'binary', description: 'Image or GIF up to 2 MB' })
  })
);

export const alertSoundBodySchema = z.compile(
  z.object({
    sound: z.file().openapi({ type: 'string', format: 'binary', description: 'WAV, MP3 or FLAC up to 30 seconds' })
  })
);

export const alertSoundPayloadSchema = z.compile(z.object({ sound_key: z.string().nullable() }));

export const queuedAlertParamsSchema = z.compile(z.object({ alertId: uuidSchema }));

const queuedAlertPayloadSchema = z.object({ id: z.string(), kind: z.enum(alertKinds), nick: z.string() });

export const alertQueuePayloadSchema = z.compile(
  z.object({ playing: queuedAlertPayloadSchema.nullable(), waiting: queuedAlertPayloadSchema.array() })
);
