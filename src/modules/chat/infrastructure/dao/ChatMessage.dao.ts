import { eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';

import { ChatMessageEditInsert, ChatMessageInsert, ChatMessageSelect, IChatMessageDao } from './IChatMessage.dao';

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

  async createEdit(edit: ChatMessageEditInsert) {
    const [row] = await this.db.insert(chatMessageEdits).values(edit).returning();
    if (!row) {
      throw new Error('Failed to save chat message edit');
    }
    return row;
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(chat).where(eq(chat.id, id));
    return row ?? null;
  }

  async findEditById(id: string) {
    const [row] = await this.db.select().from(chatMessageEdits).where(eq(chatMessageEdits.id, id));
    return row ?? null;
  }

  async update(message: ChatMessageSelect) {
    const [row] = await this.db.update(chat).set(message).where(eq(chat.id, message.id)).returning();
    if (!row) {
      throw new Error('Failed to save chat message');
    }
    return row;
  }
}
