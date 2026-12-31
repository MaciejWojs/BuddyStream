export type NotificationRow = {
  owner: { avatarKey: string | null; avatarPlaceholder: string | null; id: string; username: string };
  readAt: Date | null;
  startedAt: Date;
  streamId: string;
  title: string;
};

export interface INotificationDao {
  addForFollowers(streamId: string, followeeId: string): Promise<string[]>;
  deleteBefore(date: Date): Promise<void>;
  findRecent(recipientId: string, since: Date, limit: number): Promise<NotificationRow[]>;
  markAllRead(recipientId: string): Promise<void>;
}
