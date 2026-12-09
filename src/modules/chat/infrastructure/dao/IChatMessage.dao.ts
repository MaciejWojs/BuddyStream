import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';

export type ChatMessageSelect = typeof chat.$inferSelect;

export type ChatMessageInsert = typeof chat.$inferInsert;

export interface IChatMessageDao {
  create(message: ChatMessageInsert): Promise<ChatMessageSelect>;
  findById(id: string): Promise<ChatMessageSelect | null>;
  findRecentByStream(streamId: string, limit: number): Promise<ChatMessageSelect[]>;
  update(message: ChatMessageSelect): Promise<ChatMessageSelect>;
}
