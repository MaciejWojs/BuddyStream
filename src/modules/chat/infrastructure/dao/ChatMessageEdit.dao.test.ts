import { randomUUIDv7 } from 'bun';

import { IChatMessageDao } from './IChatMessage.dao';
import { type ChatMessageEditInsert, type ChatMessageEditSelect, IChatMessageEditDao } from './IChatMessageEdit.dao';

export class ChatMessageEditDaoTest implements IChatMessageEditDao {
  private readonly editsById = new Map<string, ChatMessageEditSelect>();

  constructor(private readonly messages: IChatMessageDao) {
    this.messages = messages;
  }

  private copy(row: ChatMessageEditSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(edit: ChatMessageEditInsert) {
    const row = this.materialize(edit);
    const message = await this.messages.findById(row.message_id);
    if (this.editsById.has(row.id) || !message) {
      throw new Error('Failed to save chat message edit');
    }

    this.editsById.set(row.id, row);
    return { ...row };
  }

  async findById(id: string) {
    return this.copy(this.editsById.get(id));
  }

  private materialize(data: ChatMessageEditInsert): ChatMessageEditSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      message_id: data.message_id,
      previous_body: data.previous_body,
      edited_by: data.edited_by,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }
}
