import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamId } from '../../domain/value-objects/StreamId';
import { AnnounceStream } from './AnnounceStream';

export class MarkStreamLive {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly announceStream: AnnounceStream
  ) {}

  // TODO: call only after the signal is confirmed (EventBridge Stream Start or GetStream).
  async execute(streamId: StreamId, startedAt: Date, ivsStreamId: IvsStreamId): Promise<Stream> {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new StreamError('stream.not_found');
    }

    const live = stream.markLive(startedAt, ivsStreamId);
    await this.streamRepository.save(live);
    try {
      await this.announceStream.execute(live);
    } catch (error) {
      // The stream is live either way.
      console.error('stream announcement failed', live.id.value, error);
    }
    return live;
  }
}
