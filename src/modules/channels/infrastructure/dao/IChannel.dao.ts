import { channels } from '@/infrastructure/db/schema/streaming/core/channels';

export type ChannelSelect = typeof channels.$inferSelect;

export type ChannelInsert = typeof channels.$inferInsert;

export interface IChannelDao {
  findById(id: string): Promise<ChannelSelect | null>;
  findByIds(ids: string[]): Promise<ChannelSelect[]>;
  findByOwnerId(ownerId: string): Promise<ChannelSelect | null>;
  save(channel: ChannelInsert): Promise<ChannelSelect>;
}
