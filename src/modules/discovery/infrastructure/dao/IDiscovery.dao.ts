import { type ChannelSummary, type LiveStream } from '../../domain/repositories/IDiscovery.repository';

export type LiveStreamRow = Omit<LiveStream, 'id' | 'startedAt'> & { id: string; startedAt: Date | null };

export interface IDiscoveryDao {
  findChannel(username: string): Promise<ChannelSummary | null>;
  findFollowed(followerId: string): Promise<ChannelSummary[]>;
  findLive(): Promise<LiveStreamRow[]>;
  findLiveByOwner(ownerId: string): Promise<LiveStreamRow | null>;
  searchChannels(query: string, limit: number): Promise<ChannelSummary[]>;
  searchLive(query: string): Promise<LiveStreamRow[]>;
}
