import {
  type INotificationDao,
  type NotificationRow
} from '@/modules/notifications/infrastructure/dao/INotification.dao';

import { type ChannelDaoTest } from '../../channels/dao/Channel.dao.test';
import { type FollowDaoTest } from '../../follows/dao/Follow.dao.test';
import { type UserSettingsDaoTest } from '../../settings/dao/UserSettings.dao.test';
import { type StreamDaoTest } from '../../streams/dao/Stream.dao.test';
import { type UserDaoTest } from '../../users/dao/User.dao.test';

type Row = { createdAt: Date; readAt: Date | null; recipientId: string; streamId: string };

export class NotificationDaoTest implements INotificationDao {
  rows: Row[] = [];

  constructor(
    private readonly channels: ChannelDaoTest,
    private readonly follows: FollowDaoTest,
    private readonly settings: UserSettingsDaoTest,
    private readonly streams: StreamDaoTest,
    private readonly users: UserDaoTest
  ) {}

  async addForFollowers(streamId: string, followeeId: string) {
    const known = new Set(this.rows.filter((row) => row.streamId === streamId).map((row) => row.recipientId));
    const added = this.follows.rows
      .filter((row) => row.followee_id === followeeId && !known.has(row.follower_id))
      .filter((row) => this.settings.rows.get(row.follower_id)?.notifies_streams !== false)
      .map((row) => row.follower_id);
    this.rows.push(...added.map((recipientId) => ({ createdAt: new Date(), readAt: null, recipientId, streamId })));
    return added;
  }

  async deleteBefore(date: Date) {
    this.rows = this.rows.filter((row) => row.createdAt >= date);
  }

  async findRecent(recipientId: string, since: Date, limit: number) {
    const rows = this.rows
      .filter((row) => row.recipientId === recipientId && row.createdAt >= since)
      .reverse()
      .slice(0, limit);
    return Promise.all(rows.map((row) => this.describe(row)));
  }

  private async describe({ createdAt, readAt, streamId }: Row): Promise<NotificationRow> {
    const stream = await this.streams.findById(streamId);
    const channel = await this.channels.findById(stream!.channel_id);
    const owner = await this.users.findById(channel!.owner_id);
    return {
      owner: {
        avatarKey: owner!.avatar_key,
        avatarPlaceholder: owner!.avatar_placeholder,
        id: owner!.id,
        username: owner!.username
      },
      readAt,
      startedAt: stream!.published_at ?? createdAt,
      streamId,
      title: stream!.title
    };
  }

  async markAllRead(recipientId: string) {
    for (const row of this.rows.filter((row) => row.recipientId === recipientId)) {
      row.readAt ??= new Date();
    }
  }
}
