import 'zod/compile';
import { z } from 'zod';

const positiveInt = z.int().positive();

export const domainLimitsSchema = z.strictObject({
  force_uuid_v7: z.boolean().default(false),
  limits: z.strictObject({
    alerts: z.strictObject({
      default_volume_percent: positiveInt,
      follow_again_seconds: positiveInt,
      max_image_bytes: positiveInt,
      max_sound_bytes: positiveInt,
      max_sound_seconds: positiveInt,
      max_volume_percent: positiveInt,
      queued_seconds: positiveInt,
      reconnect_ms: positiveInt,
      shown_seconds: positiveInt,
      throttle_seconds: positiveInt
    }),
    images: z.strictObject({
      max_bytes: positiveInt,
      max_pixels: positiveInt,
      retry_ms: positiveInt,
      widths: z.strictObject({
        alerts: positiveInt.array(),
        avatars: positiveInt.array(),
        thumbnails: positiveInt.array()
      })
    }),
    notifications: z.strictObject({
      max_listed: positiveInt,
      stored_seconds: positiveInt
    }),
    recordings: z.strictObject({
      first_search_ms: positiveInt,
      last_search_ms: positiveInt,
      max_listed: positiveInt,
      max_start_difference_ms: positiveInt
    }),
    search: z.strictObject({
      max_channels: positiveInt
    }),
    statistics: z.strictObject({
      history_minutes: positiveInt,
      months: positiveInt,
      report_fresh_ms: positiveInt,
      report_interval_ms: positiveInt,
      report_stored_seconds: positiveInt,
      top_chatters: positiveInt,
      watch_interval_ms: positiveInt
    }),
    streams: z.strictObject({
      max_private_seconds: positiveInt,
      reconnect_ms: positiveInt,
      sync_interval_ms: positiveInt
    }),
    users: z.strictObject({
      min_username_length: positiveInt,
      max_username_length: positiveInt,
      min_password_length: positiveInt,
      max_password_length: positiveInt,
      min_password_strength: z.int().min(0).max(4)
    }),
    roles: z.strictObject({
      min_name_length: positiveInt,
      min_code_length: positiveInt
    }),
    permissions: z.strictObject({
      min_code_length: positiveInt
    }),
    refresh_tokens: z.strictObject({
      min_secret_length: positiveInt,
      max_secret_length: positiveInt
    }),
    auth: z.strictObject({
      extends_per_second: positiveInt
    }),
    chat: z.strictObject({
      cached_block_seconds: positiveInt,
      history_size: positiveInt,
      max_block_seconds: positiveInt,
      min_block_seconds: positiveInt,
      per_second: z.strictObject({
        edit: positiveInt,
        join: positiveInt,
        moderate: positiveInt,
        react: positiveInt,
        send: positiveInt
      }),
      reactions_stored_seconds: positiveInt,
      test_message_seconds: positiveInt
    })
  })
});
