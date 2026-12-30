import { boolean, pgTable, primaryKey, smallint, text, uuid, varchar } from 'drizzle-orm/pg-core';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { alertKinds } from '@/modules/alerts/domain/AlertKind';

import { users } from './users';
import { timestamps } from './utilities';

/** Only what the streamer has changed. Without a row the defaults apply. */
export const alertSettings = pgTable(
  'alert_settings',
  {
    user_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text({ enum: alertKinds }).notNull(),
    enabled: boolean().notNull(),
    message: varchar({ length: APP_CONFIG.database.limits.alerts.max_message_length }).notNull(),
    image_key: varchar({ length: APP_CONFIG.database.limits.shared.max_assets_key_length }),
    sound_key: varchar({ length: APP_CONFIG.database.limits.shared.max_assets_key_length }),
    sound_seconds: smallint(),
    /** In percent. */
    volume: smallint().default(APP_CONFIG.domain.limits.alerts.default_volume_percent).notNull(),
    ...timestamps
  },
  (table) => [primaryKey({ columns: [table.user_id, table.kind] })]
);
