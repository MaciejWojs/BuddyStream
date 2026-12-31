import { Stream } from '../../domain/entities/Stream';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { type IAutoPublish } from '../IAutoPublish';

/** Shows a new recording to everybody, unless they could not watch the stream either. */
export class PublishReadyRecording implements IAutoPublish {
  constructor(private readonly streamRepository: IStreamRepository) {}

  async execute({ id, isPublic }: Stream) {
    if (isPublic) {
      await this.streamRepository.change(id, (current) => current.publishRecording(new Date()));
    }
  }
}
