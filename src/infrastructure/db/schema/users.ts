import { sql } from 'drizzle-orm';
import { pgTable, text, timestamp, uniqueIndex, varchar } from 'drizzle-orm/pg-core';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

import { timestamps, uuidv7 } from './utilities';

const dbLimits = APP_CONFIG.database.limits;
const MAX_USERNAME_LENGTH = dbLimits.users.max_username_length;
const MAX_EMAIL_LENGTH = dbLimits.users.max_email_length;
const MAX_HASH_LENGTH = dbLimits.shared.max_hash_length;
const MAX_ASSETS_KEY_LENGTH = dbLimits.shared.max_assets_key_length;

export const users = pgTable(
  'users',
  {
    id: uuidv7().primaryKey(),
    username: varchar({ length: MAX_USERNAME_LENGTH }).notNull(),
    email: varchar({ length: MAX_EMAIL_LENGTH }).notNull().unique(),
    password_hash: varchar({ length: MAX_HASH_LENGTH }).notNull(),
    avatar_key: varchar({ length: MAX_ASSETS_KEY_LENGTH }),
    avatar_placeholder: text(),
    /** Since when the account cannot be used. */
    blocked_at: timestamp({ withTimezone: true }),
    ...timestamps
  },
  (table) => [
    // `Ada` and `ada` are the same name.
    uniqueIndex('users_username_lower_idx').on(sql`lower(${table.username})`)
  ]
);
