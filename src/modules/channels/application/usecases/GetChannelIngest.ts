import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type Broadcasting } from '@/shared/video/Broadcasting';

import { ChannelError } from '../../domain/errors/ChannelErrors';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { ChannelId } from '../../domain/value-objects/ChannelId';

/** Gives the owner what OBS needs to send the video. */
export class GetChannelIngest {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly broadcasting?: Broadcasting
  ) {}

  async execute(ownerId: UserId, channelId: ChannelId) {
    const channel = await this.channelRepository.findById(channelId);
    if (channel?.ownerId.value !== ownerId.value) {
      throw new ChannelError('channel.not_found');
    }
    if (!channel.ivs || !this.broadcasting) {
      throw new ChannelError('channel.video.not_configured');
    }
    return {
      server: `rtmps://${channel.ivs.ingestEndpoint.value}:443/app/`,
      streamKey: this.broadcasting.keys.decrypt(channel.ivs.encryptedStreamKey.value)
    };
  }
}
