import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';

export type ChatMessageSelect = typeof chat.$inferSelect;

export type ChatMessageInsert = typeof chat.$inferInsert;

export type ChatMessageEditSelect = typeof chatMessageEdits.$inferSelect;

export type ChatMessageEditInsert = typeof chatMessageEdits.$inferInsert;

export interface IChatMessageDao {
  create(message: ChatMessageInsert): Promise<ChatMessageSelect>;
  createEdit(edit: ChatMessageEditInsert): Promise<ChatMessageEditSelect>;
  findById(id: string): Promise<ChatMessageSelect | null>;
  findEditById(id: string): Promise<ChatMessageEditSelect | null>;
  update(message: ChatMessageSelect): Promise<ChatMessageSelect>;
}
