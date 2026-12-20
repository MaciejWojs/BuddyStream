import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';

import { Stream } from '../entities/Stream';
import { StreamId } from '../value-objects/StreamId';

export interface IStreamRepository {
  /** Passes the current stream to `decide` under a lock and saves what it returns. */
  change(id: StreamId, decide: (stream: Stream) => Stream): Promise<Stream>;
  findActive(): Promise<Stream[]>;
  findActiveByChannelId(channelId: ChannelId): Promise<Stream | null>;
  findById(id: StreamId): Promise<Stream | null>;
  save(stream: Stream): Promise<void>;
}
