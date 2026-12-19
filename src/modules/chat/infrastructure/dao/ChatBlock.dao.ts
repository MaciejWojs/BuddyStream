import { and, asc, eq, gt } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { chatBlocks } from '@/infrastructure/db/schema/streaming/chat/chat-blocks';

import { ChatBlockInsert, IChatBlockDao } from './IChatBlock.dao';

const ofUser = (channelId: string, userId: string) =>
  and(eq(chatBlocks.channel_id, channelId), eq(chatBlocks.user_id, userId));

export class ChatBlockDao implements IChatBlockDao {
  constructor(private readonly db: DatabaseClient) {}

  async delete(channelId: string, userId: string, now: Date) {
    const [row] = await this.db.delete(chatBlocks).where(ofUser(channelId, userId)).returning();
    return row !== undefined && row.expires_at > now;
  }

  async findActive(channelId: string, userId: string, now: Date) {
    const [row] = await this.db
      .select()
      .from(chatBlocks)
      .where(and(ofUser(channelId, userId), gt(chatBlocks.expires_at, now)));
    return row ?? null;
  }

  async findActiveByChannel(channelId: string, now: Date) {
    return this.db
      .select()
      .from(chatBlocks)
      .where(and(eq(chatBlocks.channel_id, channelId), gt(chatBlocks.expires_at, now)))
      .orderBy(asc(chatBlocks.expires_at));
  }

  async upsert(block: ChatBlockInsert) {
    await this.db
      .insert(chatBlocks)
      .values(block)
      .onConflictDoUpdate({
        set: { blocked_by: block.blocked_by, created_at: block.created_at, expires_at: block.expires_at },
        target: [chatBlocks.channel_id, chatBlocks.user_id]
      });
  }
}
