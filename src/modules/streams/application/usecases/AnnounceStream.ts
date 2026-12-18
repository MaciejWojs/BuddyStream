import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { IUserEvents } from '@/shared/events/UserEvent';

import { Stream } from '../../domain/entities/Stream';

/** Tells the followers of the channel owner that the stream is live. Only those who are online get it. */
export class AnnounceStream {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly followRepository: IFollowRepository,
    private readonly userEvents: IUserEvents
  ) {}

  async execute(stream: Stream): Promise<void> {
    const channel = await this.channelRepository.findById(stream.channelId);
    const { startedAt } = stream.period;
    if (!channel || !startedAt) {
      return;
    }
    const followers = await this.followRepository.findFollowerIds(channel.ownerId);
    this.userEvents.send(
      followers.map((follower) => follower.value),
      {
        data: {
          ownerId: channel.ownerId.value,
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
