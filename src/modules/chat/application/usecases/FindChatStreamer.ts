import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { GetStreamChannel } from './GetStreamChannel';

/** Whose chat it is, also after the stream has ended. */
export class FindChatStreamer {
  constructor(
    private readonly getStreamChannel: GetStreamChannel,
    private readonly access: ChatAccessPolicy
  ) {}

  async execute(streamId: StreamId) {
    return this.access.channelOwner(await this.getStreamChannel.execute(streamId));
  }
}
