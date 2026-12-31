import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamId } from '../../domain/value-objects/StreamId';

/** Only the owner sees the stream until they make it public. */
export class MarkStreamLive {
  constructor(private readonly streamRepository: IStreamRepository) {}

  /** Call only after IVS has confirmed the signal. */
  async execute(streamId: StreamId, startedAt: Date, ivsStreamId: IvsStreamId) {
    return this.streamRepository.change(streamId, (stream) => stream.markLive(startedAt, ivsStreamId));
  }
}
