import { and, desc, eq, isNotNull, isNull, ne, sql } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';
import { chatMessageEvents } from '@/infrastructure/db/schema/streaming/chat/chat-message-events';

import { ChatMessageInsert, ChatMessageSelect, ChatMessageWrite, IChatMessageDao } from './IChatMessage.dao';

const isDeletion = sql`${chatMessageEvents.payload}->>'type' = 'deleted'`;

export class ChatMessageDao implements IChatMessageDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async change<Write extends ChatMessageWrite>(
    id: string,
    decide: (message: ChatMessageSelect, deletedBy: string | null) => Write
  ) {
    return this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(chat).where(eq(chat.id, id)).for('update');
      if (!current) {
        return null;
      }
      // Read after the lock: every deletion is logged under it.
      const [deletion] = current.deleted_at
        ? await tx
            .select({ actorId: chatMessageEvents.actor_id })
            .from(chatMessageEvents)
            .where(and(eq(chatMessageEvents.message_id, id), isDeletion))
            .orderBy(desc(chatMessageEvents.created_at), desc(chatMessageEvents.id))
            .limit(1)
        : [];
      const write = decide(current, deletion?.actorId ?? null);
      if (write.edit || write.event) {
        const { body, deleted_at, updated_at } = write.message;
        await tx.update(chat).set({ body, deleted_at, updated_at }).where(eq(chat.id, id));
      }
      if (write.edit) {
        await tx.insert(chatMessageEdits).values(write.edit);
      }
      if (write.event) {
        await tx.insert(chatMessageEvents).values(write.event);
      }
      return write;
    });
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

  async findRecentByStream(streamId: string, limit: number) {
    return this.db
      .select()
      .from(chat)
      .where(and(eq(chat.stream_id, streamId), isNull(chat.deleted_at)))
      .orderBy(desc(chat.created_at), desc(chat.id))
      .limit(limit);
  }

  async findRemovedByOthers(streamId: string, limit: number) {
    const isRemoved = and(eq(chat.stream_id, streamId), isNotNull(chat.deleted_at));
    const lastDeletions = this.db
      .selectDistinctOn([chatMessageEvents.message_id], {
        actorId: chatMessageEvents.actor_id,
        messageId: chatMessageEvents.message_id
      })
      .from(chatMessageEvents)
      .innerJoin(chat, eq(chat.id, chatMessageEvents.message_id))
      .where(and(isRemoved, isDeletion))
      .orderBy(chatMessageEvents.message_id, desc(chatMessageEvents.created_at), desc(chatMessageEvents.id))
      .as('last_deletions');
    return this.db
      .select({ deletedBy: lastDeletions.actorId, message: chat })
      .from(chat)
      .innerJoin(lastDeletions, eq(lastDeletions.messageId, chat.id))
      .where(ne(lastDeletions.actorId, chat.user_id))
      .orderBy(desc(chat.deleted_at))
      .limit(limit);
  }
}
