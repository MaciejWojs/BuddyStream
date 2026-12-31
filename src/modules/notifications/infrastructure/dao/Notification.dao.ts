import { and, desc, eq, gte, isNull, lt, sql } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { followers } from '@/infrastructure/db/schema/followers';
import { notifications } from '@/infrastructure/db/schema/notifications';
import { channels } from '@/infrastructure/db/schema/streaming/core/channels';
import { streams } from '@/infrastructure/db/schema/streaming/core/streams';
import { userSettings } from '@/infrastructure/db/schema/user-settings';
import { users } from '@/infrastructure/db/schema/users';

import { INotificationDao } from './INotification.dao';

export class NotificationDao implements INotificationDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async addForFollowers(streamId: string, followeeId: string) {
    const rows = await this.db
      .insert(notifications)
      .select(
        this.db
          .select({
            created_at: sql`now()`.as('created_at'),
            read_at: sql`null::timestamptz`.as('read_at'),
            recipient_id: followers.follower_id,
            stream_id: sql`${streamId}::uuid`.as('stream_id')
          })
          .from(followers)
          .leftJoin(userSettings, eq(userSettings.user_id, followers.follower_id))
          // Without a row the user has not turned them off.
          .where(and(eq(followers.followee_id, followeeId), sql`${userSettings.notifies_streams} is not false`))
      )
      .onConflictDoNothing()
      .returning({ id: notifications.recipient_id });
    return rows.map((row) => row.id);
  }

  async deleteBefore(date: Date) {
    await this.db.delete(notifications).where(lt(notifications.created_at, date));
  }

  async findRecent(recipientId: string, since: Date, limit: number) {
    return this.db
      .select({
        owner: {
          avatarKey: users.avatar_key,
          avatarPlaceholder: users.avatar_placeholder,
          id: users.id,
          username: users.username
        },
        readAt: notifications.read_at,
        startedAt: sql<Date>`coalesce(${streams.published_at}, ${notifications.created_at})`.mapWith(
          notifications.created_at
        ),
        streamId: streams.id,
        title: streams.title
      })
      .from(notifications)
      .innerJoin(streams, eq(streams.id, notifications.stream_id))
      .innerJoin(channels, eq(channels.id, streams.channel_id))
      .innerJoin(users, eq(users.id, channels.owner_id))
      .where(and(eq(notifications.recipient_id, recipientId), gte(notifications.created_at, since)))
      .orderBy(desc(notifications.created_at))
      .limit(limit);
  }

  async markAllRead(recipientId: string) {
    await this.db
      .update(notifications)
      .set({ read_at: new Date() })
      .where(and(eq(notifications.recipient_id, recipientId), isNull(notifications.read_at)));
  }
}
