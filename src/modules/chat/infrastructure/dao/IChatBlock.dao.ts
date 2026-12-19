import { chatBlocks } from '@/infrastructure/db/schema/streaming/chat/chat-blocks';

export type ChatBlockSelect = typeof chatBlocks.$inferSelect;

export type ChatBlockInsert = typeof chatBlocks.$inferInsert;

export interface IChatBlockDao {
  delete(channelId: string, userId: string, now: Date): Promise<boolean>;
  findActive(channelId: string, userId: string, now: Date): Promise<ChatBlockSelect | null>;
  findActiveByChannel(channelId: string, now: Date): Promise<ChatBlockSelect[]>;
  upsert(block: ChatBlockInsert): Promise<void>;
}
