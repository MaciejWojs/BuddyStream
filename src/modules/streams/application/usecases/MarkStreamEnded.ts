import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';

export class MarkStreamEnded {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(streamId: StreamId, endedAt: Date) {
    const stream = await this.streamRepository.change(streamId, (current) => current.markEnded(endedAt));
    // Not `endedAt`: the stream may have moved it to its start.
    await this.events.publish('stream.ended', { endedAt: stream.period.endedAt ?? endedAt, streamId });
    return stream;
  }
}
