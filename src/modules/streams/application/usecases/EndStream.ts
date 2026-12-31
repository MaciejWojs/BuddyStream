import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
import { TakeOffAir } from './TakeOffAir';

/** For administrators. The owner ends a stream in the broadcasting program. */
export class EndStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly requireGlobalPermission: RequireGlobalPermission,
    private readonly takeOffAir: TakeOffAir
  ) {}

  async execute(actorId: UserId, streamId: StreamId) {
    await this.requireGlobalPermission.execute(actorId, 'stream.end');
    const stream = await this.streamRepository.findById(streamId);
    const channel = stream && (await this.channelRepository.findById(stream.channelId));
    if (!channel) {
      throw new StreamError('stream.not_found');
    }
    if (stream.status !== StreamStatus.LIVE) {
      throw new StreamError('stream.status.not_live');
    }
    await this.takeOffAir.execute(channel);
  }
}
