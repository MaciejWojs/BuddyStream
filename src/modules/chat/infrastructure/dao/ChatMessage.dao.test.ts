import { randomUUIDv7 } from 'bun';

import {
  type ChatMessageEditInsert,
  type ChatMessageEditSelect,
  type ChatMessageInsert,
  type ChatMessageSelect,
  IChatMessageDao
} from './IChatMessage.dao';

export class ChatMessageDaoTest implements IChatMessageDao {
  private readonly editsById = new Map<string, ChatMessageEditSelect>();

  private readonly messagesById = new Map<string, ChatMessageSelect>();

  private copyEdit(row: ChatMessageEditSelect | undefined) {
    return row ? { ...row } : null;
  }

  private copyMessage(row: ChatMessageSelect | undefined) {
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

  async createEdit(edit: ChatMessageEditInsert) {
    const row = this.materializeEdit(edit);
    if (this.editsById.has(row.id) || !this.messagesById.has(row.message_id)) {
      throw new Error('Failed to save chat message edit');
    }

    this.editsById.set(row.id, row);
    return { ...row };
  }

  async findById(id: string) {
    return this.copyMessage(this.messagesById.get(id));
  }

  async findEditById(id: string) {
    return this.copyEdit(this.editsById.get(id));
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

  private materializeEdit(data: ChatMessageEditInsert): ChatMessageEditSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      message_id: data.message_id,
      previous_body: data.previous_body,
      edited_by: data.edited_by,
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
