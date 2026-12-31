import { Channel } from '@/modules/channels/domain/entities/Channel';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { type VideoSession } from '@/shared/video/ILiveVideo';

import { Stream } from '../../domain/entities/Stream';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamDescription } from '../../domain/value-objects/StreamDescription';
import { StreamTitle } from '../../domain/value-objects/StreamTitle';
import { type IAutoPublish } from '../IAutoPublish';
import { MarkStreamLive } from './MarkStreamLive';

/** Gives a stream to the video that arrives on a channel: the one its owner has prepared, or one like the last. */
export class StartStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly markStreamLive: MarkStreamLive,
    private readonly userRepository: IUserRepository,
    private readonly publishStarted: IAutoPublish,
    private readonly keepPrivate: IAutoPublish
  ) {}

  async execute(channel: Channel, session: VideoSession, prepared?: Stream) {
    const last = await this.streamRepository.findLastEnded(channel.id);
    // IVS may still list the session of the previous stream for a moment after it was stopped.
    if (last?.period.endedAt && session.startedAt <= last.period.endedAt) {
      return;
    }
    const stream = await this.start(channel, session, prepared, last);
    const autoPublish = channel.publishing.streams ? this.publishStarted : this.keepPrivate;
    await autoPublish.execute(stream);
  }

  private async start(channel: Channel, session: VideoSession, prepared: Stream | undefined, last: Stream | null) {
    const ivsStreamId = new IvsStreamId(session.id);
    if (prepared) {
      return this.markStreamLive.execute(prepared.id, session.startedAt, ivsStreamId);
    }
    const { description, title } = last ?? (await this.describe(channel));
    const stream = Stream.create(channel.id, title, description).markLive(session.startedAt, ivsStreamId);
    await this.streamRepository.save(stream);
    return stream;
  }

  /** Only for the first stream of a channel. The owner can change it at any time. */
  private async describe(channel: Channel) {
    const owner = await this.userRepository.findById(channel.ownerId);
    const name = owner?.username.value ?? '';
    return { description: new StreamDescription(name), title: new StreamTitle(name) };
  }
}
