import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { type IRecordings } from '@/shared/video/IRecordings';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { DurationMs } from '../../domain/value-objects/DurationMs';
import { RecordingKey } from '../../domain/value-objects/RecordingKey';

// Recordings are ready about 95 s after the signal is lost.
const FIRST_SEARCH_MS = 60_000;
/** Then it is not coming, for example because the channel is older than the recordings. */
const LAST_SEARCH_MS = 30 * 60_000;

/** Finds the recordings of the streams that have ended. */
export class SyncRecordings {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly recordings: IRecordings
  ) {}

  async execute() {
    const waiting = await this.streamRepository.findWithoutRecording();
    const streams = waiting.filter((stream) => getAge(stream) >= FIRST_SEARCH_MS);
    if (streams.length === 0) {
      return;
    }
    const channels = await this.channelRepository.findByIds(streams.map((stream) => stream.channelId));
    const arns = new Map(channels.map((channel) => [channel.id.value, channel.ivs?.arn.value]));
    for (const stream of streams) {
      try {
        await this.sync(stream, arns.get(stream.channelId.value));
      } catch (error) {
        // Another instance was faster.
        if (!(error instanceof StreamError && error.code === 'stream.recording.not_processing')) {
          console.error('recording sync failed', stream.id.value, error);
        }
      }
    }
  }

  private async sync(stream: Stream, arn: string | undefined) {
    const { publishedAt, startedAt } = stream.period;
    const found = arn && publishedAt && startedAt ? await this.recordings.find(arn, startedAt, publishedAt) : 'failed';
    if (found === 'failed' || (!found && getAge(stream) >= LAST_SEARCH_MS)) {
      await this.streamRepository.change(stream.id, (current) => current.failRecording());
    } else if (found) {
      const [key, duration] = [new RecordingKey(found.key), new DurationMs(found.durationMs)];
      await this.streamRepository.change(stream.id, (current) => current.addRecording(key, duration));
    }
  }
}

function getAge(stream: Stream) {
  return Date.now() - (stream.period.endedAt?.getTime() ?? 0);
}
