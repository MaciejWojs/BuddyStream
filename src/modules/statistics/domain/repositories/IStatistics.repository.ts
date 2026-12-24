import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export type TopChatter = {
  messages: number;
  user: { avatarKey: string | null; avatarPlaceholder: string | null; id: string; username: string };
};

/** `month` looks like `2026-12`. */
export type StreamMonth = { averageMs: number; month: string; streams: number };

/** Deleted messages do not count anywhere. */
export interface IStatisticsRepository {
  /** The owner is not a chatter, but their messages count. */
  countChat(streamId: StreamId, ownerId: UserId): Promise<{ chatters: number; messages: number }>;
  /** Only the minutes with messages, by the time they start at. */
  countMessagesByMinute(streamId: StreamId, since: Date): Promise<Map<number, number>>;
  /** Only the months with streams that have ended, from the latest. */
  findMonths(channelId: ChannelId, limit: number): Promise<StreamMonth[]>;
  findTopChatters(streamId: StreamId, ownerId: UserId, limit: number): Promise<TopChatter[]>;
}
