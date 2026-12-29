import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type Broadcasting } from '@/shared/video/Broadcasting';

import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
import { MarkStreamEnded } from './MarkStreamEnded';
import { TakeOffAir } from './TakeOffAir';

export class EndStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly requireGlobalPermission: RequireGlobalPermission,
    private readonly markStreamEnded: MarkStreamEnded,
    private readonly takeOffAir: TakeOffAir,
    private readonly broadcasting?: Broadcasting
  ) {}

  async execute(actorId: UserId, streamId: StreamId) {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new StreamError('stream.not_found');
    }
    const channel = await this.channelRepository.findById(stream.channelId);
    if (!channel) {
      throw new StreamError('stream.not_found');
    }
    const own = channel.ownerId.value === actorId.value;
    if (!own) {
      await this.requireGlobalPermission.execute(actorId, 'stream.end');
    }
    if (stream.status !== StreamStatus.LIVE) {
      throw new StreamError('stream.status.not_live');
    }

    if (!own) {
      await this.takeOffAir.execute(channel);
      return;
    }
    // First the video. If IVS fails, the stream stays live and the owner can try again.
    if (channel.ivs) {
      await this.broadcasting?.video.stopStream(channel.ivs.arn.value);
    }
    await this.markStreamEnded.execute(streamId, new Date());
  }
}
