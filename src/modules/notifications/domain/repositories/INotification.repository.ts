import { type StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { type UserSummary } from '@/modules/users/domain/userSummary';
import { type UserId } from '@/modules/users/domain/value-objects/UserId';

/** Somebody whom the recipient follows has started a stream. */
export type Notification = {
  isRead: boolean;
  owner: UserSummary;
  startedAt: Date;
  streamId: StreamId;
  title: string;
};

export interface INotificationRepository {
  /**
   * One for each follower who has not turned them off, also when it is called again. Returns the followers who got a
   * new one.
   */
  addForFollowers(streamId: StreamId, followeeId: UserId): Promise<UserId[]>;
  deleteBefore(date: Date): Promise<void>;
  /** The newest first. */
  findRecent(recipientId: UserId, since: Date, limit: number): Promise<Notification[]>;
  markAllRead(recipientId: UserId): Promise<void>;
}
