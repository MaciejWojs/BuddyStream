import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';
import { chatMessageEvents } from '@/infrastructure/db/schema/streaming/chat/chat-message-events';

export type ChatMessageSelect = typeof chat.$inferSelect;

export type ChatMessageInsert = typeof chat.$inferInsert;

export type ChatMessageEventInsert = typeof chatMessageEvents.$inferInsert;

export type ChatMessageEditSelect = typeof chatMessageEdits.$inferSelect;

export type ChatMessageEditInsert = typeof chatMessageEdits.$inferInsert;

export type ChatMessageWrite = {
  edit?: ChatMessageEditInsert;
  event?: ChatMessageEventInsert;
  message: ChatMessageSelect;
};

export interface IChatMessageDao {
  change<Write extends ChatMessageWrite>(
    id: string,
    decide: (message: ChatMessageSelect, deletedBy: string | null) => Write
  ): Promise<Write | null>;
  /** `null` when the id is already taken. */
  create(message: ChatMessageInsert): Promise<ChatMessageSelect | null>;
  findById(id: string): Promise<ChatMessageSelect | null>;
  findRecentByStream(streamId: string, limit: number): Promise<ChatMessageSelect[]>;
  findRemovedByOthers(streamId: string, limit: number): Promise<{ deletedBy: string; message: ChatMessageSelect }[]>;
}
