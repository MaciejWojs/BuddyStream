import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';

import { Stream } from '../entities/Stream';
import { StreamId } from '../value-objects/StreamId';

export interface IStreamRepository {
  /** Passes the current stream to `decide` under a lock and saves what it returns. */
  change(id: StreamId, decide: (stream: Stream) => Stream): Promise<Stream>;
  /** Deletes the stream unless it has started. Tells whether it did. */
  deleteReady(id: StreamId): Promise<boolean>;
  findActive(): Promise<Stream[]>;
  findActiveByChannelId(channelId: ChannelId): Promise<Stream | null>;
  findById(id: StreamId): Promise<Stream | null>;
  /** The last stream of the channel that is over. */
  findLastEnded(channelId: ChannelId): Promise<Stream | null>;
  /** Those that have ended and whose recording is not ready yet. */
  findWithoutRecording(): Promise<Stream[]>;
  save(stream: Stream): Promise<void>;
}
