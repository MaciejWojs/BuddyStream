import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';

export class MarkStreamEnded {
  constructor(private readonly streamRepository: IStreamRepository) {}

  async execute(streamId: StreamId, endedAt: Date) {
    return this.streamRepository.change(streamId, (stream) => stream.markEnded(endedAt));
  }
}
