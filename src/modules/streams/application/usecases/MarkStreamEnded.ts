import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';

export class MarkStreamEnded {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly events: IDomainEvents,
    private readonly recorded: boolean
  ) {}

  async execute(streamId: StreamId, endedAt: Date) {
    const stream = await this.streamRepository.change(streamId, (current) => current.markEnded(endedAt, this.recorded));
    // Not `endedAt`: the stream may have moved it to its start.
    await this.events.publish('stream.ended', { endedAt: stream.period.endedAt ?? endedAt, streamId });
    return stream;
  }
}
