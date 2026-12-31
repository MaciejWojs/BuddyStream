import { index, pgTable, primaryKey, timestamp, uuid } from 'drizzle-orm/pg-core';

import { streams } from './streaming/core/streams';
import { users } from './users';

/** Who was told that a stream has started. The name and the title come from the stream, so they are never out of date. */
export const notifications = pgTable(
  'notifications',
  {
    recipient_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stream_id: uuid()
      .notNull()
      .references(() => streams.id, { onDelete: 'cascade' }),
    read_at: timestamp({ withTimezone: true }),
    created_at: timestamp({ withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    primaryKey({ columns: [table.recipient_id, table.stream_id] }),
    index('notifications_recipient_created_at_idx').on(table.recipient_id, table.created_at)
  ]
);
