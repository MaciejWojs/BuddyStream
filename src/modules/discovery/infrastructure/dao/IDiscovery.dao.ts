import {
  type ChannelSummary,
  type LiveStream,
  type OwnRecording,
  type RecordingFilter
} from '../../domain/repositories/IDiscovery.repository';

export type LiveStreamRow = Omit<LiveStream, 'id' | 'startedAt'> & { id: string; startedAt: Date | null };

export type RecordingRow = LiveStreamRow & { durationMs: number | null; key: string | null };

export type OwnRecordingRow = Omit<OwnRecording, 'id' | 'status'> & {
  id: string;
  status: OwnRecording['status'] | null;
};

export interface IDiscoveryDao {
  findChannel(username: string): Promise<ChannelSummary | null>;
  findFollowed(followerId: string): Promise<ChannelSummary[]>;
  findLive(): Promise<LiveStreamRow[]>;
  findLiveByOwner(ownerId: string): Promise<LiveStreamRow | null>;
  findOwnRecordings(ownerId: string, since: Date): Promise<OwnRecordingRow[]>;
  findRecording(id: string, since: Date, viewerId?: string): Promise<RecordingRow | null>;
  findRecordings(filter: Omit<RecordingFilter, 'ownerId'> & { ownerId?: string }): Promise<RecordingRow[]>;
  searchChannels(query: string, limit: number): Promise<ChannelSummary[]>;
  searchLive(query: string): Promise<LiveStreamRow[]>;
}
