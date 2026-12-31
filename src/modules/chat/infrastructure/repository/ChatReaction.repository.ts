import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type HashStore } from '@/infrastructure/key-value/HashStore';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import {
  type ChatReaction,
  chatReactions,
  IChatReactionRepository
} from '../../domain/repositories/IChatReaction.repository';

const TTL_SECONDS = APP_CONFIG.domain.limits.chat.reactions_stored_seconds;

/** One hash per stream, from the user to the reaction, so changing it is a single write. */
export class ChatReactionRepository implements IChatReactionRepository {
  constructor(private readonly store: HashStore) {}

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

function storeKey(streamId: StreamId) {
  return `chat:reactions:${streamId.value}`;
}
