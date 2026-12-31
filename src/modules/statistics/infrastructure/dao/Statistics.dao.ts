import { and, asc, count, countDistinct, desc, eq, gte, isNotNull, isNull, ne, sql } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { streams } from '@/infrastructure/db/schema/streaming/core/streams';
import { users } from '@/infrastructure/db/schema/users';

import { IStatisticsDao } from './IStatistics.dao';

const minute = sql`extract(epoch from date_trunc('minute', ${chat.created_at})) * 1000`.mapWith(Number);
// A stream from the night of the first belongs to the month that the streamer sees on the clock.
const month = sql<string>`to_char(${streams.published_at} at time zone 'Europe/Warsaw', 'YYYY-MM')`;
const averageMs = sql`avg(extract(epoch from ${streams.ended_at} - ${streams.published_at})) * 1000`.mapWith(Number);

export class StatisticsDao implements IStatisticsDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async countChat(streamId: string, ownerId: string) {
    const [row] = await this.db
      .select({
        chatters: sql`${countDistinct(chat.user_id)} filter (where ${ne(chat.user_id, ownerId)})`.mapWith(Number),
        messages: count()
      })
      .from(chat)
      .where(isShown(streamId));
    return row ?? { chatters: 0, messages: 0 };
  }

  async countMessagesByMinute(streamId: string, since: Date) {
    return this.db
      .select({ messages: count(), minute })
      .from(chat)
      .where(and(isShown(streamId), gte(chat.created_at, since)))
      .groupBy(minute);
  }

  async findMonths(channelId: string, limit: number) {
    return this.db
      .select({ averageMs, month, streams: count() })
      .from(streams)
      .where(and(eq(streams.channel_id, channelId), isNotNull(streams.published_at), isNotNull(streams.ended_at)))
      .groupBy(month)
      .orderBy(desc(month))
      .limit(limit);
  }

  async findTopChatters(streamId: string, ownerId: string, limit: number) {
    return this.db
      .select({
        messages: count(),
        user: {
          avatarKey: users.avatar_key,
          avatarPlaceholder: users.avatar_placeholder,
          id: users.id,
          username: users.username
        }
      })
      .from(chat)
      .innerJoin(users, eq(users.id, chat.user_id))
      .where(and(isShown(streamId), ne(chat.user_id, ownerId)))
      .groupBy(users.id)
      .orderBy(desc(count()), asc(users.username))
      .limit(limit);
  }
}

function isShown(streamId: string) {
  return and(eq(chat.stream_id, streamId), isNull(chat.deleted_at));
}
