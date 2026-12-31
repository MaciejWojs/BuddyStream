import { Stream } from '../../domain/entities/Stream';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { type IAutoPublish } from '../IAutoPublish';
import { AnnounceStream } from './AnnounceStream';

/** Shows a stream to everybody from its start, so that the recording is whole. */
export class PublishStartedStream implements IAutoPublish {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly announceStream: AnnounceStream
  ) {}

  async execute({ id }: Stream) {
    const stream = await this.streamRepository.change(id, (current) =>
      current.publish(current.period.startedAt ?? new Date())
    );
    await this.announceStream.execute(stream);
  }
}
