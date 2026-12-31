import { channels } from '@/infrastructure/db/schema/streaming/core/channels';

export type ChannelSelect = typeof channels.$inferSelect;

export type ChannelInsert = typeof channels.$inferInsert;

export interface IChannelDao {
  change(id: string, decide: (channel: ChannelSelect) => Promise<ChannelSelect>): Promise<ChannelSelect | null>;
  findById(id: string): Promise<ChannelSelect | null>;
  findByIds(ids: string[]): Promise<ChannelSelect[]>;
  findByIdsOrArns(ids: string[], arns: string[]): Promise<ChannelSelect[]>;
  findByOwnerId(ownerId: string): Promise<ChannelSelect | null>;
  save(channel: ChannelInsert): Promise<ChannelSelect | null>;
}
