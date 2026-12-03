import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';

import { Stream } from '../entities/Stream';
import { StreamId } from '../value-objects/StreamId';

export interface IStreamRepository {
  findActiveByChannelId(channelId: ChannelId): Promise<Stream | null>;
  findById(id: StreamId): Promise<Stream | null>;
  save(stream: Stream): Promise<void>;
}
