import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamDescription } from '../../domain/value-objects/StreamDescription';
import { StreamId } from '../../domain/value-objects/StreamId';
import { StreamTitle } from '../../domain/value-objects/StreamTitle';
import { findOwnStream } from '../findOwnStream';

export class ChangeStreamDetails {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(ownerId: UserId, streamId: StreamId, title: StreamTitle, description: StreamDescription) {
    await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);
    const stream = await this.streamRepository.change(streamId, (current) => current.changeDetails(title, description));
    await this.events.publish('stream.changed', { appearance: stream.appearance(), streamId });
    return stream;
  }
}
