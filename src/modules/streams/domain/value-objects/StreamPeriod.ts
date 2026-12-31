import { StreamError } from '../errors/StreamErrors';

export class StreamPeriod {
  private constructor(
    readonly startedAt: Date | null,
    readonly endedAt: Date | null,
    readonly publishedAt: Date | null
  ) {}

  static create(startedAt: Date | null, endedAt: Date | null, publishedAt: Date | null = null): StreamPeriod {
    if ([startedAt, endedAt, publishedAt].some((date) => date !== null && Number.isNaN(date.getTime()))) {
      throw new StreamError('stream.period.invalid');
    }
    if (endedAt !== null && startedAt === null) {
      throw new StreamError('stream.period.ended_without_start');
    }
    if (startedAt !== null && endedAt !== null && endedAt.getTime() < startedAt.getTime()) {
      throw new StreamError('stream.period.ended_before_start');
    }
    if (publishedAt !== null && (startedAt === null || publishedAt.getTime() < startedAt.getTime())) {
      throw new StreamError('stream.period.published_before_start');
    }
    return new StreamPeriod(startedAt, endedAt, publishedAt);
  }
}
