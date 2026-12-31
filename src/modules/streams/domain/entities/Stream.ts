import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';

import { StreamError } from '../errors/StreamErrors';
import { DurationMs } from '../value-objects/DurationMs';
import { IvsStreamId } from '../value-objects/IvsStreamId';
import { LikesCount } from '../value-objects/LikesCount';
import { MediaConvertJobId } from '../value-objects/MediaConvertJobId';
import { RecordingKey } from '../value-objects/RecordingKey';
import { RecordingStatus } from '../value-objects/RecordingStatus';
import { StreamDescription } from '../value-objects/StreamDescription';
import { StreamId } from '../value-objects/StreamId';
import { StreamPeriod } from '../value-objects/StreamPeriod';
import { StreamStatus } from '../value-objects/StreamStatus';
import { StreamTitle } from '../value-objects/StreamTitle';
import { ThumbnailKey } from '../value-objects/ThumbnailKey';

const MAX_PRIVATE_MS = APP_CONFIG.domain.limits.streams.max_private_seconds * 1_000;

export class Stream {
  constructor(
    readonly id: StreamId,
    readonly channelId: ChannelId,
    readonly title: StreamTitle,
    readonly description: StreamDescription,
    readonly status: StreamStatus,
    readonly thumbnailKey: ThumbnailKey | null,
    readonly thumbnailPlaceholder: string | null,
    readonly likesCount: LikesCount | null,
    readonly ivsStreamId: IvsStreamId | null,
    readonly recordingKey: RecordingKey | null,
    readonly recordingStatus: RecordingStatus | null,
    /** Until then only the owner sees the recording. */
    readonly recordingPublishedAt: Date | null,
    readonly durationMs: DurationMs | null,
    readonly mediaConvertJobId: MediaConvertJobId | null,
    readonly period: StreamPeriod,
    readonly createdAt: Date,
    readonly updatedAt: Date | null
  ) {}

  static create(channelId: ChannelId, title: StreamTitle, description: StreamDescription) {
    return new Stream(
      new StreamId(),
      channelId,
      title,
      description,
      StreamStatus.READY,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      StreamPeriod.create(null, null),
      new Date(),
      null
    );
  }

  /** When it ends unless the owner publishes it first. `null` when it is not both live and private. */
  get privateUntil() {
    const { startedAt } = this.period;
    return this.status === StreamStatus.LIVE && startedAt && !this.isPublic
      ? new Date(startedAt.getTime() + MAX_PRIVATE_MS)
      : null;
  }

  /** Whether everybody can watch it now. */
  get isOnAir() {
    return this.status === StreamStatus.LIVE && this.isPublic;
  }

  get isPublic() {
    return this.period.publishedAt !== null;
  }

  addRecording(recordingKey: RecordingKey, durationMs: DurationMs) {
    this.requireProcessing();
    return this.copy({ durationMs, recordingKey, recordingStatus: RecordingStatus.READY });
  }

  /** What the owner can change at any time. */
  appearance() {
    return {
      description: this.description,
      thumbnailKey: this.thumbnailKey,
      thumbnailPlaceholder: this.thumbnailPlaceholder,
      title: this.title
    };
  }

  changeDetails(title: StreamTitle, description: StreamDescription) {
    return this.copy({ description, title });
  }

  changeThumbnail(thumbnailKey: ThumbnailKey, thumbnailPlaceholder: string) {
    return this.copy({ thumbnailKey, thumbnailPlaceholder });
  }

  private copy(changes: Partial<Stream>) {
    return new Stream(
      changes.id ?? this.id,
      changes.channelId ?? this.channelId,
      changes.title ?? this.title,
      changes.description ?? this.description,
      changes.status ?? this.status,
      changes.thumbnailKey === undefined ? this.thumbnailKey : changes.thumbnailKey,
      changes.thumbnailPlaceholder === undefined ? this.thumbnailPlaceholder : changes.thumbnailPlaceholder,
      changes.likesCount === undefined ? this.likesCount : changes.likesCount,
      changes.ivsStreamId === undefined ? this.ivsStreamId : changes.ivsStreamId,
      changes.recordingKey === undefined ? this.recordingKey : changes.recordingKey,
      changes.recordingStatus === undefined ? this.recordingStatus : changes.recordingStatus,
      changes.recordingPublishedAt === undefined ? this.recordingPublishedAt : changes.recordingPublishedAt,
      changes.durationMs === undefined ? this.durationMs : changes.durationMs,
      changes.mediaConvertJobId === undefined ? this.mediaConvertJobId : changes.mediaConvertJobId,
      changes.period ?? this.period,
      changes.createdAt ?? this.createdAt,
      new Date()
    );
  }

  failRecording() {
    this.requireProcessing();
    return this.copy({ recordingStatus: RecordingStatus.FAILED });
  }

  hideRecording() {
    this.requireRecording();
    return this.copy({ recordingPublishedAt: null });
  }

  /** `recorded` says that a recording will appear later. */
  markEnded(endedAt: Date, recorded = false) {
    const { publishedAt, startedAt } = this.period;
    if (this.status !== StreamStatus.LIVE || !startedAt) {
      throw new StreamError('stream.status.not_live');
    }

    const earliestEnd = publishedAt ?? startedAt;
    return this.copy({
      status: StreamStatus.ENDED,
      recordingStatus: recorded ? RecordingStatus.PROCESSING : this.recordingStatus,
      // IVS and this server have different clocks, and the signal may be lost before the stream becomes public.
      period: StreamPeriod.create(startedAt, endedAt < earliestEnd ? earliestEnd : endedAt, publishedAt)
    });
  }

  markLive(startedAt: Date, ivsStreamId: IvsStreamId) {
    if (this.status !== StreamStatus.READY) {
      throw new StreamError('stream.status.not_ready');
    }

    return this.copy({
      status: StreamStatus.LIVE,
      ivsStreamId,
      period: StreamPeriod.create(startedAt, null)
    });
  }

  publish(publishedAt: Date) {
    const { startedAt } = this.period;
    if (this.status !== StreamStatus.LIVE || !startedAt) {
      throw new StreamError('stream.status.not_live');
    }
    if (this.isPublic) {
      throw new StreamError('stream.already_public');
    }
    // IVS and this server have different clocks.
    return this.copy({
      period: StreamPeriod.create(startedAt, null, publishedAt < startedAt ? startedAt : publishedAt)
    });
  }

  publishRecording(publishedAt: Date) {
    this.requireRecording();
    return this.copy({ recordingPublishedAt: this.recordingPublishedAt ?? publishedAt });
  }

  /** Forgets the recording, also one that has failed. The stream stays with its chat and statistics. */
  removeRecording() {
    if (this.recordingStatus === null || this.recordingStatus === RecordingStatus.PROCESSING) {
      throw new StreamError('stream.recording.not_found');
    }
    return this.copy({ durationMs: null, recordingKey: null, recordingPublishedAt: null, recordingStatus: null });
  }

  private requireProcessing() {
    if (this.recordingStatus !== RecordingStatus.PROCESSING) {
      throw new StreamError('stream.recording.not_processing');
    }
  }

  private requireRecording() {
    if (this.recordingStatus !== RecordingStatus.READY) {
      throw new StreamError('stream.recording.not_found');
    }
  }
}
