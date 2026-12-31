import { boolean, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { languages } from '@/shared/language';

import { users } from './users';
import { timestamps } from './utilities';

/** Only of those who have changed something. Without a row the defaults apply. */
export const userSettings = pgTable('user_settings', {
  user_id: uuid()
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  /** `null` is the language of the browser. */
  language: text({ enum: languages }),
  chat_times: boolean().default(true).notNull(),
  chat_large: boolean().default(false).notNull(),
  notifies_streams: boolean().default(true).notNull(),
  ...timestamps
});
