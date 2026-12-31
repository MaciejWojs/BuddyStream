import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamDescription } from '../../domain/value-objects/StreamDescription';
import { StreamTitle } from '../../domain/value-objects/StreamTitle';

export class CreateStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository
  ) {}

  async execute(
    ownerId: UserId,
    channelId: ChannelId,
    title: StreamTitle,
    description: StreamDescription
  ): Promise<Stream> {
    const channel = await this.channelRepository.findById(channelId);
    if (!channel || channel.ownerId.value !== ownerId.value) {
      throw new StreamError('stream.channel.not_found');
    }

    const stream = Stream.create(channelId, title, description);
    await this.streamRepository.save(stream);
    return stream;
  }
}
