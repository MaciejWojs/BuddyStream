import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatBlock } from '../entities/ChatBlock';

/** Blocks that have expired are never returned. */
export interface IChatBlockRepository {
  find(channelId: ChannelId, userId: UserId): Promise<ChatBlock | null>;
  findByChannel(channelId: ChannelId): Promise<ChatBlock[]>;
  /** Returns false if there was no block to remove. */
  remove(channelId: ChannelId, userId: UserId): Promise<boolean>;
  /** Replaces the previous block of this user on this channel. */
  save(block: ChatBlock): Promise<void>;
}
