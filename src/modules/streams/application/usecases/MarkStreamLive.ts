import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamId } from '../../domain/value-objects/StreamId';

export class MarkStreamLive {
  constructor(private readonly streamRepository: IStreamRepository) {}

  // TODO: call only after the signal is confirmed (EventBridge Stream Start or GetStream).
  async execute(streamId: StreamId, startedAt: Date, ivsStreamId: IvsStreamId): Promise<Stream> {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new StreamError('stream.not_found');
    }

    const live = stream.markLive(startedAt, ivsStreamId);
    await this.streamRepository.save(live);
    return live;
  }
}
