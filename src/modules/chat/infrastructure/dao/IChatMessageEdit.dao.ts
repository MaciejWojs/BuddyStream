import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';

export type ChatMessageEditSelect = typeof chatMessageEdits.$inferSelect;

export type ChatMessageEditInsert = typeof chatMessageEdits.$inferInsert;

export interface IChatMessageEditDao {
  create(edit: ChatMessageEditInsert): Promise<ChatMessageEditSelect>;
  findById(id: string): Promise<ChatMessageEditSelect | null>;
}
