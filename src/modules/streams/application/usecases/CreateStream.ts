import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamDescription } from '../../domain/value-objects/StreamDescription';
import { StreamId } from '../../domain/value-objects/StreamId';
import { StreamPeriod } from '../../domain/value-objects/StreamPeriod';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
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

    const activeStream = await this.streamRepository.findActiveByChannelId(channelId);
    if (activeStream) {
      throw new StreamError('stream.already_active');
    }

    const stream = new Stream(
      new StreamId(),
      channelId,
      title,
      description,
      new StreamStatus('ready'),
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      StreamPeriod.create(null, null),
      new Date(),
      null
    );
    await this.streamRepository.save(stream);
    return stream;
  }
}
