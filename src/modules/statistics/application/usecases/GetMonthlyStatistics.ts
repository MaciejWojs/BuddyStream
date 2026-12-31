import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IStatisticsRepository } from '../../domain/repositories/IStatistics.repository';

const MONTHS = APP_CONFIG.domain.limits.statistics.months;

/** How long the streams of the user were in each of the last months, from the latest. */
export class GetMonthlyStatistics {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly statisticsRepository: IStatisticsRepository
  ) {}

  async execute(ownerId: UserId) {
    const channel = await this.channelRepository.findByOwnerId(ownerId);
    return channel ? this.statisticsRepository.findMonths(channel.id, MONTHS) : [];
  }
}
