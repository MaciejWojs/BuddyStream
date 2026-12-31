import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';

import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';

export class GetStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly userRepository: IUserRepository,
    private readonly followRepository: IFollowRepository,
    private readonly viewerCountRepository: IViewerCountRepository
  ) {}

  async execute(streamId: StreamId) {
    const stream = await this.streamRepository.findById(streamId);
    // The same answer for a private stream, so that nobody learns about it.
    if (!stream?.isPublic) {
      throw new StreamError('stream.not_found');
    }
    const channel = await this.channelRepository.findById(stream.channelId);
    if (!channel) {
      throw new StreamError('stream.not_found');
    }
    const owner = await this.userRepository.findById(channel.ownerId);
    if (!owner) {
      throw new StreamError('stream.not_found');
    }
    const isLive = stream.status === StreamStatus.LIVE;
    const [followers, viewers] = await Promise.all([
      this.followRepository.countFollowers(owner.userId),
      isLive ? this.viewerCountRepository.count(streamId) : 0
    ]);
    // The address belongs to the channel, so after the end it would play the next stream.
    const playbackUrl = isLive ? (channel.ivs?.playbackUrl ?? null) : null;
    return { followers, owner, playbackUrl, stream, viewers };
  }
}
