import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { MINUTE_MS, startOfMinute } from '../../domain/minutes';
import { IStatisticsRepository } from '../../domain/repositories/IStatistics.repository';
import { IViewerCountRepository } from '../../domain/repositories/IViewerCount.repository';

const { history_minutes: HISTORY_MINUTES, top_chatters: TOP_CHATTERS } = APP_CONFIG.domain.limits.statistics;

export type LiveStatistics = NonNullable<Awaited<ReturnType<GetLiveStatistics['execute']>>>;

export class GetLiveStatistics {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly streamRepository: IStreamRepository,
    private readonly statisticsRepository: IStatisticsRepository,
    private readonly viewerCountRepository: IViewerCountRepository
  ) {}

  /** `null` when the user has no stream that others can watch. */
  async execute(ownerId: UserId) {
    const channel = await this.channelRepository.findByOwnerId(ownerId);
    if (!channel) {
      return null;
    }
    const stream = await this.streamRepository.findActiveByChannelId(channel.id);
    if (!stream?.isOnAir || !stream.period.publishedAt) {
      return null;
    }
    const now = Date.now();
    const startedAt = stream.period.publishedAt.getTime();
    const last = startOfMinute(now);
    // IVS and this server have different clocks.
    const first = Math.min(last, Math.max(startOfMinute(startedAt), last - (HISTORY_MINUTES - 1) * MINUTE_MS));

    const [{ chatters, messages }, messagesByMinute, topChatters, viewers, viewersByMinute] = await Promise.all([
      this.statisticsRepository.countChat(stream.id, ownerId),
      this.statisticsRepository.countMessagesByMinute(stream.id, new Date(first)),
      this.statisticsRepository.findTopChatters(stream.id, ownerId, TOP_CHATTERS),
      this.viewerCountRepository.count(stream.id),
      this.viewerCountRepository.findByMinute(stream.id)
    ]);
    return {
      chatters,
      history: Array.from({ length: (last - first) / MINUTE_MS + 1 }, (_, index) => {
        const minute = first + index * MINUTE_MS;
        return {
          messages: messagesByMinute.get(minute) ?? 0,
          minute: new Date(minute),
          viewers: viewersByMinute.get(minute) ?? 0
        };
      }),
      // In the first minute the average would jump with every message.
      messagesPerMinute: messages / Math.max(1, (now - startedAt) / MINUTE_MS),
      topChatters,
      viewers
    };
  }
}
