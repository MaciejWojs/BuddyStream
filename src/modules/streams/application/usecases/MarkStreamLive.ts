import { Stream } from '../../domain/entities/Stream';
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
    const live = await this.streamRepository.change(streamId, (stream) => stream.markLive(startedAt, ivsStreamId));
    try {
      await this.announceStream.execute(live);
    } catch (error) {
      // The stream is live either way.
      console.error('stream announcement failed', live.id.value, error);
    }
    return live;
  }
}
