import { Channel } from '@/modules/channels/domain/entities/Channel';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { type IRecordings } from '@/shared/video/IRecordings';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { DurationMs } from '../../domain/value-objects/DurationMs';
import { RecordingKey } from '../../domain/value-objects/RecordingKey';
import { type IAutoPublish } from '../IAutoPublish';

// Recordings are ready about 95 s after the signal is lost.
const FIRST_SEARCH_MS = 60_000;
/** Then it is not coming, for example because the channel is older than the recordings. */
const LAST_SEARCH_MS = 30 * 60_000;

/** Finds the recordings of the streams that have ended. */
export class SyncRecordings {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly recordings: IRecordings,
    private readonly publishReady: IAutoPublish,
    private readonly keepPrivate: IAutoPublish
  ) {}

  async execute() {
    const waiting = await this.streamRepository.findWithoutRecording();
    const streams = waiting.filter((stream) => getAge(stream) >= FIRST_SEARCH_MS);
    if (streams.length === 0) {
      return;
    }
    const found = await this.channelRepository.findByIds(streams.map((stream) => stream.channelId));
    const channels = new Map(found.map((channel) => [channel.id.value, channel]));
    for (const stream of streams) {
      try {
        await this.sync(stream, channels.get(stream.channelId.value));
      } catch (error) {
        // Another instance was faster.
        if (!(error instanceof StreamError && error.code === 'stream.recording.not_processing')) {
          console.error('recording sync failed', stream.id.value, error);
        }
      }
    }
  }

  private async sync(stream: Stream, channel: Channel | undefined) {
    const arn = channel?.ivs?.arn.value;
    const { publishedAt, startedAt } = stream.period;
    const wasPrivate = publishedAt && startedAt && publishedAt > startedAt;
    const found =
      arn && startedAt ? await this.recordings.find(arn, startedAt, wasPrivate ? publishedAt : null) : 'failed';
    if (found === 'failed' || (!found && getAge(stream) >= LAST_SEARCH_MS)) {
      await this.streamRepository.change(stream.id, (current) => current.failRecording());
    } else if (found) {
      const [key, duration] = [new RecordingKey(found.key), new DurationMs(found.durationMs)];
      const recorded = await this.streamRepository.change(stream.id, (current) => current.addRecording(key, duration));
      const autoPublish = channel?.publishing.recordings ? this.publishReady : this.keepPrivate;
      await autoPublish.execute(recorded);
    }
  }
}

function getAge(stream: Stream) {
  return Date.now() - (stream.period.endedAt?.getTime() ?? 0);
}
