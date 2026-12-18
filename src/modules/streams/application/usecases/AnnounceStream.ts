import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { IUserEvents } from '@/shared/events/UserEvent';

import { Stream } from '../../domain/entities/Stream';

/** Tells the followers of the channel owner that the stream is live. Only those who are online get it. */
export class AnnounceStream {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly followRepository: IFollowRepository,
    private readonly userRepository: IUserRepository,
    private readonly userEvents: IUserEvents
  ) {}

  async execute(stream: Stream): Promise<void> {
    const channel = await this.channelRepository.findById(stream.channelId);
    const { startedAt } = stream.period;
    if (!channel || !startedAt) {
      return;
    }
    const [owner, followers] = await Promise.all([
      this.userRepository.findById(channel.ownerId),
      this.followRepository.findFollowerIds(channel.ownerId)
    ]);
    if (!owner) {
      return;
    }
    this.userEvents.send(
      followers.map((follower) => follower.value),
      {
        data: {
          owner: {
            avatar_key: owner.avatarKey,
            avatar_placeholder: owner.avatarPlaceholder,
            id: owner.userId.value,
            username: owner.username.value
          },
          startedAt: startedAt.toISOString(),
          streamId: stream.id.value,
          title: stream.title.value
        },
        id: Bun.randomUUIDv7(),
        type: 'stream_started'
      }
    );
  }
}
