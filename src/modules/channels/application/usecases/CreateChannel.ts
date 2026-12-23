import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type Broadcasting } from '@/shared/video/Broadcasting';

import { Channel } from '../../domain/entities/Channel';
import { ChannelError } from '../../domain/errors/ChannelErrors';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { ChannelId } from '../../domain/value-objects/ChannelId';
import { IvsBinding } from '../../domain/value-objects/IvsBinding';

export class CreateChannel {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly broadcasting?: Broadcasting
  ) {}

  async execute(ownerId: UserId): Promise<Channel> {
    const existingChannel = await this.channelRepository.findByOwnerId(ownerId);
    if (existingChannel) {
      throw new ChannelError('channel.already_exists');
    }

    const id = new ChannelId();
    if (!this.broadcasting) {
      return this.save(new Channel(id, ownerId, null, new Date(), null));
    }

    const { keys, video } = this.broadcasting;
    const { arn, ingestEndpoint, playbackUrl, streamKey } = await video.createChannel(id.value);
    try {
      const encryptedStreamKey = keys.encrypt(streamKey);
      const ivs = IvsBinding.create({ arn, encryptedStreamKey, ingestEndpoint, playbackUrl });
      return await this.save(new Channel(id, ownerId, ivs, new Date(), null));
    } catch (error) {
      // Nobody would ever find this IVS channel again.
      await video.deleteChannel(arn).catch((cause: unknown) => {
        console.error('IVS channel was left behind', arn, cause);
      });
      throw error;
    }
  }

  private async save(channel: Channel) {
    await this.channelRepository.save(channel);
    return channel;
  }
}
