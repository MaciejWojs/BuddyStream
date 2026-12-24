import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export type Owner = { avatarKey: string | null; avatarPlaceholder: string | null; id: string; username: string };

export type ChannelSummary = { followers: number; owner: Owner };

export type LiveStream = ChannelSummary & {
  description: string;
  id: StreamId;
  startedAt: Date;
  thumbnailKey: string | null;
  thumbnailPlaceholder: string | null;
  title: string;
};

export type Recording = LiveStream & { durationMs: number; key: string };

/** `since` leaves out what the storage has already deleted. */
export type RecordingFilter = { limit: number; since: Date; ownerId?: UserId; query?: string };

/** What the pages for viewers show, read across users, channels, streams and follows. */
export interface IDiscoveryRepository {
  /** Every user has a page, also without a channel. */
  findChannel(username: string): Promise<ChannelSummary | null>;
  findFollowed(followerId: UserId): Promise<ChannelSummary[]>;
  findLive(): Promise<LiveStream[]>;
  findLiveByOwner(ownerId: UserId): Promise<LiveStream | null>;
  findRecording(id: StreamId, since: Date): Promise<Recording | null>;
  /** The newest come first. `query` is a part of the title or of the name of the owner. */
  findRecordings(filter: RecordingFilter): Promise<Recording[]>;
  /** Only users with a channel, by a part of the name. */
  searchChannels(query: string, limit: number): Promise<ChannelSummary[]>;
  /** By a part of the title or of the name of the owner. */
  searchLive(query: string): Promise<LiveStream[]>;
}
