import { StreamError } from '../errors/StreamErrors';

export const streamStatuses = ['ready', 'live', 'ended'] as const;

export type StreamStatusValue = (typeof streamStatuses)[number];

export class StreamStatus {
  static readonly READY = new StreamStatus('ready', true);

  static readonly LIVE = new StreamStatus('live', true);

  static readonly ENDED = new StreamStatus('ended', false);

  static readonly ALL = [StreamStatus.READY, StreamStatus.LIVE, StreamStatus.ENDED];

  private constructor(
    readonly value: StreamStatusValue,
    readonly isActive: boolean
  ) {}

  static from(value: string) {
    const status = StreamStatus.ALL.find((known) => known.value === value);
    if (!status) {
      throw new StreamError('stream.status.invalid');
    }
    return status;
  }
}
