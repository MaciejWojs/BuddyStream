import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type Broadcasting } from '@/shared/video/Broadcasting';

import { ChannelError } from '../../domain/errors/ChannelErrors';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { ChannelId } from '../../domain/value-objects/ChannelId';
import { EncryptedStreamKey } from '../../domain/value-objects/EncryptedStreamKey';

export class ReplaceStreamKey {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly broadcasting?: Broadcasting
  ) {}

  async execute(ownerId: UserId, channelId: ChannelId) {
    // IVS is asked under the lock. Otherwise two requests at once could save the key that the other one has deleted.
    await this.channelRepository.change(channelId, async (channel) => {
      if (channel.ownerId.value !== ownerId.value) {
        throw new ChannelError('channel.not_found');
      }
      if (!channel.ivs || !this.broadcasting) {
        throw new ChannelError('channel.video.not_configured');
      }
      const { keys, video } = this.broadcasting;
      const streamKey = await video.replaceStreamKey(channel.ivs.arn.value);
      return channel.changeIvs(channel.ivs.withStreamKey(new EncryptedStreamKey(keys.encrypt(streamKey))));
    });
  }
}
