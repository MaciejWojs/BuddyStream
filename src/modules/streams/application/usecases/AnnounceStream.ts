import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { oldestStored } from '@/modules/notifications/application/oldestStored';
import { INotificationRepository } from '@/modules/notifications/domain/repositories/INotification.repository';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { Stream } from '../../domain/entities/Stream';

/**
 * Tells the followers of the channel owner that they can watch the stream. Those who are offline find it later in their
 * list.
 */
export class AnnounceStream {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly notificationRepository: INotificationRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  /** Never throws, because the stream is public either way. */
  async execute(stream: Stream) {
    try {
      await this.announce(stream);
    } catch (error) {
      console.error('stream announcement failed', stream.id.value, error);
    }
  }

  private async announce(stream: Stream) {
    const channel = await this.channelRepository.findById(stream.channelId);
    const { publishedAt } = stream.period;
    if (!channel || !publishedAt) {
      return;
    }
    const owner = await this.userRepository.findById(channel.ownerId);
    if (!owner) {
      return;
    }
    const followerIds = await this.notificationRepository.addForFollowers(stream.id, owner.userId);
    await this.events.publish('stream.started', {
      followerIds,
      owner: owner.summarize(),
      startedAt: publishedAt,
      streamId: stream.id,
      title: stream.title
    });
    await this.notificationRepository.deleteBefore(oldestStored());
  }
}
