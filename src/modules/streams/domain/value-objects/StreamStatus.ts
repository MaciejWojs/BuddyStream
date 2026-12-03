import { z } from 'zod';

import { StreamError } from '../errors/StreamErrors';

const streamStatuses = ['ready', 'live', 'ended', 'failed'] as const;

const streamStatusSchema = z.compile(z.enum(streamStatuses));

export type StreamStatusValue = (typeof streamStatuses)[number];

const ACTIVE_STREAM_STATUSES = new Set<StreamStatusValue>(['ready', 'live']);

export class StreamStatus {
  private readonly status: StreamStatusValue;

  constructor(status: string) {
    if (!streamStatusSchema.validate(status)) {
      throw new StreamError('stream.status.invalid');
    }
    this.status = status;
  }

  get isActive(): boolean {
    return ACTIVE_STREAM_STATUSES.has(this.status);
  }

  get value(): StreamStatusValue {
    return this.status;
  }
}
