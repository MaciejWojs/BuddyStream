import { Channel } from '@/modules/channels/domain/entities/Channel';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { type VideoSession } from '@/shared/video/ILiveVideo';

import { Stream } from '../../domain/entities/Stream';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamDescription } from '../../domain/value-objects/StreamDescription';
import { StreamTitle } from '../../domain/value-objects/StreamTitle';
import { MarkStreamLive } from './MarkStreamLive';

/** Gives a stream to the video that arrives on a channel: the one its owner has prepared, or one like the last. */
export class StartStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly markStreamLive: MarkStreamLive,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(channel: Channel, session: VideoSession, prepared?: Stream) {
    const last = await this.streamRepository.findLastEnded(channel.id);
    // IVS may still list the session of the previous stream for a moment after it was stopped.
    if (last?.period.endedAt && session.startedAt <= last.period.endedAt) {
      return;
    }
    const ivsStreamId = new IvsStreamId(session.id);
    if (prepared) {
      await this.markStreamLive.execute(prepared.id, session.startedAt, ivsStreamId);
      return;
    }
    const { description, title } = last ?? (await this.describe(channel));
    const stream = Stream.create(channel.id, title, description);
    await this.streamRepository.save(stream.markLive(session.startedAt, ivsStreamId));
  }

  /** Only for the first stream of a channel. The owner can change it before anybody else sees it. */
  private async describe(channel: Channel) {
    const owner = await this.userRepository.findById(channel.ownerId);
    const name = owner?.username.value ?? '';
    return { description: new StreamDescription(name), title: new StreamTitle(name) };
  }
}
