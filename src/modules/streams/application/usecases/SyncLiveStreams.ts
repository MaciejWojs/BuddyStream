import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { type ILiveVideo, type VideoSession } from '@/shared/video/ILiveVideo';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
import { MarkStreamEnded } from './MarkStreamEnded';
import { MarkStreamLive } from './MarkStreamLive';

// OBS may lose the connection for a moment and come back.
const RECONNECT_TIME_MS = 30_000;

/** Starts and ends the streams according to what IVS receives. Keep one instance: it remembers the lost signals. */
export class SyncLiveStreams {
  private lostAt = new Map<string, Date>();

  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly markStreamLive: MarkStreamLive,
    private readonly markStreamEnded: MarkStreamEnded,
    private readonly video: ILiveVideo
  ) {}

  async execute() {
    const streams = await this.streamRepository.findActive();
    if (streams.length === 0) {
      this.lostAt.clear();
      return;
    }
    const [channels, sessions] = await Promise.all([
      this.channelRepository.findByIds(streams.map((stream) => stream.channelId)),
      this.video.findLiveSessions()
    ]);
    const arns = new Map(channels.map((channel) => [channel.id.value, channel.ivs?.arn.value]));
    const sessionByArn = new Map(sessions.map((session) => [session.channelArn, session]));

    const lostBefore = this.lostAt;
    this.lostAt = new Map();
    for (const stream of streams) {
      const arn = arns.get(stream.channelId.value);
      if (!arn) {
        continue;
      }
      try {
        await this.sync(stream, sessionByArn.get(arn), lostBefore.get(stream.id.value));
      } catch (error) {
        if (!changedMeanwhile(error)) {
          console.error('stream sync failed', stream.id.value, error);
        }
      }
    }
  }

  private async sync(stream: Stream, session: VideoSession | undefined, lostBefore: Date | undefined) {
    if (stream.status === StreamStatus.READY) {
      if (!session) {
        return;
      }
      // IVS may still list the session of the previous stream for a moment after it was stopped.
      const ivsStreamId = new IvsStreamId(session.id);
      const alreadyUsed = await this.streamRepository.hasIvsStream(ivsStreamId);
      if (!alreadyUsed) {
        await this.markStreamLive.execute(stream.id, session.startedAt, ivsStreamId);
      }
      return;
    }
    if (session) {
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
    (error.code === 'stream.status.not_ready' ||
      error.code === 'stream.status.not_live' ||
      error.code === 'stream.not_found')
  );
}
