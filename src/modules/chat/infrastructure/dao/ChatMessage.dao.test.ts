import { randomUUIDv7 } from 'bun';

import { type ChatMessageInsert, type ChatMessageSelect, IChatMessageDao } from './IChatMessage.dao';

export class ChatMessageDaoTest implements IChatMessageDao {
  private readonly messagesById = new Map<string, ChatMessageSelect>();

  private copy(row: ChatMessageSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(message: ChatMessageInsert) {
    const row = this.materialize(message);
    if (this.messagesById.has(row.id)) {
      throw new Error('Failed to save chat message');
    }

    this.messagesById.set(row.id, row);
    return { ...row };
  }

  async findById(id: string) {
    return this.copy(this.messagesById.get(id));
  }

  private materialize(data: ChatMessageInsert): ChatMessageSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      stream_id: data.stream_id,
      user_id: data.user_id,
      body: data.body,
      deleted_at: data.deleted_at ?? null,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  async update(message: ChatMessageSelect) {
    if (!this.messagesById.has(message.id)) {
      throw new Error('Failed to save chat message');
    }

    this.messagesById.set(message.id, { ...message });
    return { ...message };
  }
}
