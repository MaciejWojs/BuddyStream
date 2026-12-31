import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { type ILiveVideo, type VideoSession } from '@/shared/video/ILiveVideo';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
import { MarkStreamEnded } from './MarkStreamEnded';
import { StartStream } from './StartStream';
import { TakeOffAir } from './TakeOffAir';

const RECONNECT_TIME_MS = APP_CONFIG.domain.limits.streams.reconnect_ms;

/**
 * Starts and ends the streams according to what IVS receives, and ends those that stay private for too long. Keep one
 * instance: it remembers the lost signals.
 */
export class SyncLiveStreams {
  private lostAt = new Map<string, Date>();

  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly startStream: StartStream,
    private readonly markStreamEnded: MarkStreamEnded,
    private readonly takeOffAir: TakeOffAir,
    private readonly video: ILiveVideo
  ) {}

  async execute() {
    const [streams, sessions] = await Promise.all([this.streamRepository.findActive(), this.video.findLiveSessions()]);
    const channels = await this.channelRepository.findByIdsOrArns(
      streams.map((stream) => stream.channelId),
      sessions.map((session) => session.channelArn)
    );
    const sessionByArn = new Map(sessions.map((session) => [session.channelArn, session]));
    const streamByChannel = new Map(streams.map((stream) => [stream.channelId.value, stream]));

    const lostBefore = this.lostAt;
    this.lostAt = new Map();
    for (const channel of channels) {
      const stream = streamByChannel.get(channel.id.value);
      const session = channel.ivs ? sessionByArn.get(channel.ivs.arn.value) : undefined;
      try {
        await this.sync(channel, stream, session, stream && lostBefore.get(stream.id.value));
      } catch (error) {
        if (!changedMeanwhile(error)) {
          console.error('stream sync failed', channel.id.value, error);
        }
      }
    }
  }

  private async sync(
    channel: Channel,
    stream: Stream | undefined,
    session: VideoSession | undefined,
    lostBefore: Date | undefined
  ) {
    if (stream?.status !== StreamStatus.LIVE) {
      if (session) {
        await this.startStream.execute(channel, session, stream);
      }
      return;
    }
    if (session && stream.privateUntil && stream.privateUntil <= new Date()) {
      await this.takeOffAir.execute(channel);
      return;
    }
    // A channel without IVS gets no video, so its stream cannot lose it.
    if (session || !channel.ivs) {
      return;
    }

    const now = new Date();
    const lostAt = lostBefore ?? now;
    this.lostAt.set(stream.id.value, lostAt);
    if (now.getTime() - lostAt.getTime() >= RECONNECT_TIME_MS) {
      await this.markStreamEnded.execute(stream.id, lostAt);
    }
  }
}

function changedMeanwhile(error: unknown) {
  return (
    error instanceof StreamError &&
    (error.code === 'stream.already_active' ||
      error.code === 'stream.already_public' ||
      error.code === 'stream.status.not_ready' ||
      error.code === 'stream.status.not_live' ||
      error.code === 'stream.not_found')
  );
}
