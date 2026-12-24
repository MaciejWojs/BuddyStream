import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { MINUTE_MS, startOfMinute } from '../../domain/minutes';
import { IStatisticsRepository } from '../../domain/repositories/IStatistics.repository';
import { IViewerCountRepository } from '../../domain/repositories/IViewerCount.repository';

const HISTORY_MINUTES = 60;
const TOP_CHATTERS = 5;

export type LiveStatistics = NonNullable<Awaited<ReturnType<GetLiveStatistics['execute']>>>;

export class GetLiveStatistics {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly streamRepository: IStreamRepository,
    private readonly statisticsRepository: IStatisticsRepository,
    private readonly viewerCountRepository: IViewerCountRepository
  ) {}

  /** `null` when the user has no live stream. */
  async execute(ownerId: UserId) {
    const channel = await this.channelRepository.findByOwnerId(ownerId);
    const stream = channel && (await this.streamRepository.findActiveByChannelId(channel.id));
    if (stream?.status !== StreamStatus.LIVE || !stream.period.startedAt) {
      return null;
    }
    const now = Date.now();
    const startedAt = stream.period.startedAt.getTime();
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
