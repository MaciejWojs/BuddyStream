import { type IStatisticsDao } from '@/modules/statistics/infrastructure/dao/IStatistics.dao';

import { type ChatMessageDaoTest } from '../../chat/dao/ChatMessage.dao.test';
import { type StreamDaoTest } from '../../streams/dao/Stream.dao.test';
import { type UserDaoTest } from '../../users/dao/User.dao.test';

const MINUTE = 60_000;

export class StatisticsDaoTest implements IStatisticsDao {
  constructor(
    private readonly messages: ChatMessageDaoTest,
    private readonly streams: StreamDaoTest,
    private readonly users: UserDaoTest
  ) {}

  async countChat(streamId: string, ownerId: string) {
    const rows = await this.findMessages(streamId);
    return {
      chatters: new Set(rows.map((row) => row.user_id).filter((id) => id !== ownerId)).size,
      messages: rows.length
    };
  }

  async countMessagesByMinute(streamId: string, since: Date) {
    const rows = (await this.findMessages(streamId)).filter((row) => row.created_at >= since);
    const minutes = Map.groupBy(rows, (row) => Math.floor(row.created_at.getTime() / MINUTE) * MINUTE);
    return [...minutes].map(([minute, inMinute]) => ({ messages: inMinute.length, minute }));
  }

  private findMessages(streamId: string) {
    return this.messages.findRecentByStream(streamId, Number.POSITIVE_INFINITY);
  }

  async findMonths(channelId: string, limit: number) {
    const ended = this.streams.rows.flatMap(({ channel_id, ended_at, published_at }) =>
      channel_id === channelId && published_at && ended_at
        ? [{ length: ended_at.getTime() - published_at.getTime(), month: published_at.toISOString().slice(0, 7) }]
        : []
    );
    return [...Map.groupBy(ended, ({ month }) => month)]
      .map(([month, streams]) => ({
        averageMs: streams.reduce((sum, { length }) => sum + length, 0) / streams.length,
        month,
        streams: streams.length
      }))
      .sort((left, right) => right.month.localeCompare(left.month))
      .slice(0, limit);
  }

  async findTopChatters(streamId: string, ownerId: string, limit: number) {
    const byUser = Map.groupBy(
      (await this.findMessages(streamId)).filter((row) => row.user_id !== ownerId),
      (row) => row.user_id
    );
    const chatters = await Promise.all(
      [...byUser].map(async ([userId, rows]) => {
        const user = (await this.users.findById(userId))!;
        return {
          messages: rows.length,
          user: {
            avatarKey: user.avatar_key,
            avatarPlaceholder: user.avatar_placeholder,
            id: user.id,
            username: user.username
          }
        };
      })
    );
    return chatters
      .sort((left, right) => right.messages - left.messages || left.user.username.localeCompare(right.user.username))
      .slice(0, limit);
  }
}
