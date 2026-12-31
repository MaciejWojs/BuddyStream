import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { Stream } from '../../domain/entities/Stream';

/** Tells the followers of the channel owner that they can watch the stream. Only those who are online get it. */
export class AnnounceStream {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly followRepository: IFollowRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(stream: Stream): Promise<void> {
    const channel = await this.channelRepository.findById(stream.channelId);
    const { publishedAt } = stream.period;
    if (!channel || !publishedAt) {
      return;
    }
    const [owner, followerIds] = await Promise.all([
      this.userRepository.findById(channel.ownerId),
      this.followRepository.findFollowerIds(channel.ownerId)
    ]);
    if (!owner) {
      return;
    }
    await this.events.publish('stream.started', {
      followerIds,
      owner: owner.summarize(),
      startedAt: publishedAt,
      streamId: stream.id,
      title: stream.title
    });
  }
}
