import { eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';

import { ChatMessageEditInsert, IChatMessageEditDao } from './IChatMessageEdit.dao';

export class ChatMessageEditDao implements IChatMessageEditDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async create(edit: ChatMessageEditInsert) {
    const [row] = await this.db.insert(chatMessageEdits).values(edit).returning();
    if (!row) {
      throw new Error('Failed to save chat message edit');
    }
    return row;
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(chatMessageEdits).where(eq(chatMessageEdits.id, id));
    return row ?? null;
  }
}
