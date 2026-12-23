import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Channel } from '../entities/Channel';
import { ChannelId } from '../value-objects/ChannelId';

export interface IChannelRepository {
  findById(id: ChannelId): Promise<Channel | null>;
  findByIds(ids: ChannelId[]): Promise<Channel[]>;
  findByOwnerId(ownerId: UserId): Promise<Channel | null>;
  save(channel: Channel): Promise<void>;
}
