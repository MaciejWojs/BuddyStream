import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import {
  type ChatReaction,
  chatReactions,
  IChatReactionRepository
} from '../../domain/repositories/IChatReaction.repository';

export type ChatReactionStore = Pick<IKeyValueStore, 'deleteField' | 'expire' | 'getFields' | 'setField'>;

/** Counted from the last reaction. */
const TTL_SECONDS = 24 * 60 * 60;

/** One hash per stream, from the user to the reaction, so changing it is a single write. */
export class ChatReactionRepository implements IChatReactionRepository {
  constructor(private readonly store: ChatReactionStore) {}

  async save(streamId: StreamId, userId: UserId, reaction: ChatReaction | null) {
    const key = storeKey(streamId);
    if (reaction === null) {
      await this.store.deleteField(key, userId.value);
      return;
    }
    await this.store.setField(key, userId.value, reaction);
    await this.store.expire(key, TTL_SECONDS);
  }

  async summarize(streamId: StreamId, userId: UserId) {
    const reactions = await this.store.getFields(storeKey(streamId));
    const all = Object.values(reactions);
    return {
      dislikes: all.filter((reaction) => reaction === 'dislike').length,
      likes: all.filter((reaction) => reaction === 'like').length,
      own: chatReactions.find((reaction) => reaction === reactions[userId.value]) ?? null
    };
  }
}

/** For a single instance without Valkey. */
export function memoryReactionStore(): ChatReactionStore {
  const hashes = new Map<string, Map<string, string>>();
  return {
    async deleteField(key, field) {
      hashes.get(key)?.delete(field);
    },
    // Without Valkey a restart is what clears them.
    async expire() {},
    async getFields(key) {
      return Object.fromEntries(hashes.get(key) ?? []);
    },
    async setField(key, field, value) {
      hashes.set(key, (hashes.get(key) ?? new Map<string, string>()).set(field, value));
    }
  };
}

function storeKey(streamId: StreamId) {
  return `chat:reactions:${streamId.value}`;
}
