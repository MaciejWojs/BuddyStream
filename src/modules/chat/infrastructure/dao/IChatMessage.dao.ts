import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEvents } from '@/infrastructure/db/schema/streaming/chat/chat-message-events';

export type ChatMessageSelect = typeof chat.$inferSelect;

export type ChatMessageInsert = typeof chat.$inferInsert;

export type ChatMessageEventInsert = typeof chatMessageEvents.$inferInsert;

export interface IChatMessageDao {
  create(message: ChatMessageInsert): Promise<ChatMessageSelect>;
  findById(id: string): Promise<ChatMessageSelect | null>;
  findDeletedBy(id: string): Promise<string | null>;
  findRecentByStream(streamId: string, limit: number): Promise<ChatMessageSelect[]>;
  findRemovedByOthers(streamId: string, limit: number): Promise<{ deletedBy: string; message: ChatMessageSelect }[]>;
  /** Updates the message and logs the event in one transaction. */
  moderate(message: ChatMessageSelect, event: ChatMessageEventInsert): Promise<void>;
  update(message: ChatMessageSelect): Promise<ChatMessageSelect>;
}
