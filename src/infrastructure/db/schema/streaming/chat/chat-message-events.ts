import { index, jsonb, pgTable, uuid } from 'drizzle-orm/pg-core';

import { users } from '../../users';
import { timestamps, uuidv7 } from '../../utilities';
import { chat } from './chat';

export const chatMessageEvents = pgTable(
  'chat_message_events',
  {
    id: uuidv7().primaryKey(),
    message_id: uuid()
      .notNull()
      .references(() => chat.id, { onDelete: 'cascade' }),
    actor_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    payload: jsonb().$type<{ type: 'deleted' | 'restored' }>().notNull(),
    ...timestamps
  },
  (table) => [index('chat_message_events_message_created_at_idx').on(table.message_id, table.created_at)]
);
