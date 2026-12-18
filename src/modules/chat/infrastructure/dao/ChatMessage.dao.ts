import { and, desc, eq, isNull, sql } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEvents } from '@/infrastructure/db/schema/streaming/chat/chat-message-events';

import { ChatMessageEventInsert, ChatMessageInsert, ChatMessageSelect, IChatMessageDao } from './IChatMessage.dao';

export class ChatMessageDao implements IChatMessageDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async create(message: ChatMessageInsert) {
    const [row] = await this.db.insert(chat).values(message).returning();
    if (!row) {
      throw new Error('Failed to save chat message');
    }
    return row;
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(chat).where(eq(chat.id, id));
    return row ?? null;
  }

  async findDeletedBy(id: string) {
    const [row] = await this.db
      .select({ actorId: chatMessageEvents.actor_id })
      .from(chatMessageEvents)
      .where(and(eq(chatMessageEvents.message_id, id), sql`${chatMessageEvents.payload}->>'type' = 'deleted'`))
      .orderBy(desc(chatMessageEvents.created_at), desc(chatMessageEvents.id))
      .limit(1);
    return row?.actorId ?? null;
  }

  async findRecentByStream(streamId: string, limit: number) {
    return this.db
      .select()
      .from(chat)
      .where(and(eq(chat.stream_id, streamId), isNull(chat.deleted_at)))
      .orderBy(desc(chat.created_at), desc(chat.id))
      .limit(limit);
  }

  async moderate(message: ChatMessageSelect, event: ChatMessageEventInsert) {
    await this.db.transaction(async (tx) => {
      const [row] = await tx.update(chat).set(message).where(eq(chat.id, message.id)).returning();
      if (!row) {
        throw new Error('Failed to save chat message');
      }
      await tx.insert(chatMessageEvents).values(event);
    });
  }

  async update(message: ChatMessageSelect) {
    const [row] = await this.db.update(chat).set(message).where(eq(chat.id, message.id)).returning();
    if (!row) {
      throw new Error('Failed to save chat message');
    }
    return row;
  }
}
