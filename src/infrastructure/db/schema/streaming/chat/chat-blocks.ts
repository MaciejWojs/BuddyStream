import { pgTable, primaryKey, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from '../../users';
import { timestamps } from '../../utilities';
import { channels } from '../core/channels';

/** One row per user and channel: a new block replaces the previous one. */
export const chatBlocks = pgTable(
  'chat_blocks',
  {
    channel_id: uuid()
      .notNull()
      .references(() => channels.id, { onDelete: 'cascade' }),
    user_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    blocked_by: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    expires_at: timestamp({ withTimezone: true }).notNull(),
    ...timestamps
  },
  (table) => [primaryKey({ columns: [table.channel_id, table.user_id] })]
);
