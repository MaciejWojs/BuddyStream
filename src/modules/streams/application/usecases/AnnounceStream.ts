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
