import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Channel } from '../entities/Channel';
import { ChannelId } from '../value-objects/ChannelId';

export interface IChannelRepository {
  /** Passes the current channel to `decide` under a lock and saves what it returns. */
  change(id: ChannelId, decide: (channel: Channel) => Promise<Channel>): Promise<Channel>;
  findById(id: ChannelId): Promise<Channel | null>;
  findByIds(ids: ChannelId[]): Promise<Channel[]>;
  /** Leaves out the IVS channels that belong to no channel here. */
  findByIdsOrArns(ids: ChannelId[], arns: string[]): Promise<Channel[]>;
  findByOwnerId(ownerId: UserId): Promise<Channel | null>;
  save(channel: Channel): Promise<void>;
}
