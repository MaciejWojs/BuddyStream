import { randomUUIDv7 } from 'bun';

import {
  type ChatMessageEventInsert,
  type ChatMessageInsert,
  type ChatMessageSelect,
  IChatMessageDao
} from './IChatMessage.dao';

export class ChatMessageDaoTest implements IChatMessageDao {
  readonly events: ChatMessageEventInsert[] = [];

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

  async findDeletedBy(id: string) {
    return (
      this.events.findLast(({ message_id, payload }) => message_id === id && payload.type === 'deleted')?.actor_id ??
      null
    );
  }

  async findRecentByStream(streamId: string, limit: number) {
    return [...this.messagesById.values()]
      .filter((row) => row.stream_id === streamId && row.deleted_at === null)
      .sort((left, right) => {
        const byTime = right.created_at.getTime() - left.created_at.getTime();
        if (byTime !== 0) {
          return byTime;
        }
        if (left.id === right.id) {
          return 0;
        }
        return left.id < right.id ? 1 : -1;
      })
      .slice(0, limit)
      .map((row) => ({ ...row }));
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

  async moderate(message: ChatMessageSelect, event: ChatMessageEventInsert) {
    await this.update(message);
    this.events.push(event);
  }

  async update(message: ChatMessageSelect) {
    if (!this.messagesById.has(message.id)) {
      throw new Error('Failed to save chat message');
    }

    this.messagesById.set(message.id, { ...message });
    return { ...message };
  }
}
