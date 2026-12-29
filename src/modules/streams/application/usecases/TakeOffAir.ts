import { ReplaceStreamKey } from '@/modules/channels/application/usecases/ReplaceStreamKey';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { type Broadcasting } from '@/shared/video/Broadcasting';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
import { MarkStreamEnded } from './MarkStreamEnded';

/** Ends the live stream of a channel against the will of its owner. OBS connects again as long as the key works. */
export class TakeOffAir {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly replaceStreamKey: ReplaceStreamKey,
    private readonly markStreamEnded: MarkStreamEnded,
    private readonly broadcasting?: Broadcasting
  ) {}

  async execute(channel: Channel) {
    if (channel.ivs && this.broadcasting) {
      await this.replaceStreamKey.execute(channel.ownerId, channel.id);
    }
    const stream = await this.streamRepository.findActiveByChannelId(channel.id);
    if (stream?.status === StreamStatus.LIVE) {
      await this.markStreamEnded.execute(stream.id, new Date());
    }
  }
}
