import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IStatisticsRepository } from '../../domain/repositories/IStatistics.repository';
import { IStatisticsDao } from '../dao/IStatistics.dao';

export class StatisticsRepository implements IStatisticsRepository {
  constructor(private readonly statisticsDao: IStatisticsDao) {}

  countChat(streamId: StreamId, ownerId: UserId) {
    return this.statisticsDao.countChat(streamId.value, ownerId.value);
  }

  async countMessagesByMinute(streamId: StreamId, since: Date) {
    const rows = await this.statisticsDao.countMessagesByMinute(streamId.value, since);
    return new Map(rows.map(({ messages, minute }) => [minute, messages]));
  }

  findMonths(channelId: ChannelId, limit: number) {
    return this.statisticsDao.findMonths(channelId.value, limit);
  }

  findTopChatters(streamId: StreamId, ownerId: UserId, limit: number) {
    return this.statisticsDao.findTopChatters(streamId.value, ownerId.value, limit);
  }
}
