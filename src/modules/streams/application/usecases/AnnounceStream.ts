import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { Stream } from '../../domain/entities/Stream';

/** Tells the followers of the channel owner that the stream is live. Only those who are online get it. */
export class AnnounceStream {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly followRepository: IFollowRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(stream: Stream): Promise<void> {
    const channel = await this.channelRepository.findById(stream.channelId);
    const { startedAt } = stream.period;
    if (!channel || !startedAt) {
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
      owner: {
        avatarKey: owner.avatarKey,
        avatarPlaceholder: owner.avatarPlaceholder,
        id: owner.userId,
        username: owner.username
      },
      startedAt,
      streamId: stream.id,
      title: stream.title
    });
  }
}
