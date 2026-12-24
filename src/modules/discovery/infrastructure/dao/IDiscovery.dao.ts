import {
  type ChannelSummary,
  type LiveStream,
  type RecordingFilter
} from '../../domain/repositories/IDiscovery.repository';

export type LiveStreamRow = Omit<LiveStream, 'id' | 'startedAt'> & { id: string; startedAt: Date | null };

export type RecordingRow = LiveStreamRow & { durationMs: number | null; key: string | null };

export interface IDiscoveryDao {
  findChannel(username: string): Promise<ChannelSummary | null>;
  findFollowed(followerId: string): Promise<ChannelSummary[]>;
  findLive(): Promise<LiveStreamRow[]>;
  findLiveByOwner(ownerId: string): Promise<LiveStreamRow | null>;
  findRecording(id: string, since: Date): Promise<RecordingRow | null>;
  findRecordings(filter: Omit<RecordingFilter, 'ownerId'> & { ownerId?: string }): Promise<RecordingRow[]>;
  searchChannels(query: string, limit: number): Promise<ChannelSummary[]>;
  searchLive(query: string): Promise<LiveStreamRow[]>;
}
