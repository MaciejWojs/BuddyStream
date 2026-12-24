import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { ChatError } from '../../domain/errors/ChatErrors';

/** Blocks belong to the channel, but somebody in the chat knows only the stream. */
export class GetStreamChannel {
  constructor(private readonly streamRepository: IStreamRepository) {}

  async execute(streamId: StreamId) {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new ChatError('chat.stream.not_found');
    }
    return stream.channelId;
  }
}
