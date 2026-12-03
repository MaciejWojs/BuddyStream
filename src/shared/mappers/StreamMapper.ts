import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { DurationMs } from '@/modules/streams/domain/value-objects/DurationMs';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { LikesCount } from '@/modules/streams/domain/value-objects/LikesCount';
import { MediaConvertJobId } from '@/modules/streams/domain/value-objects/MediaConvertJobId';
import { RecordingKey } from '@/modules/streams/domain/value-objects/RecordingKey';
import { RecordingStatus } from '@/modules/streams/domain/value-objects/RecordingStatus';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamPeriod } from '@/modules/streams/domain/value-objects/StreamPeriod';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { ThumbnailKey } from '@/modules/streams/domain/value-objects/ThumbnailKey';
import { StreamSelect } from '@/modules/streams/infrastructure/dao/IStream.dao';

export class StreamMapper {
  static toDomain(stream: StreamSelect): Stream {
    return new Stream(
      new StreamId(stream.id),
      new ChannelId(stream.channel_id),
      new StreamTitle(stream.title),
      new StreamDescription(stream.description),
      new StreamStatus(stream.status),
      stream.thumbnail_key ? new ThumbnailKey(stream.thumbnail_key) : null,
      stream.thumbnail_placeholder,
      stream.likes_count === null ? null : new LikesCount(stream.likes_count),
      stream.ivs_stream_id ? new IvsStreamId(stream.ivs_stream_id) : null,
      stream.recording_key ? new RecordingKey(stream.recording_key) : null,
      stream.recording_status ? new RecordingStatus(stream.recording_status) : null,
      stream.duration_ms === null ? null : new DurationMs(stream.duration_ms),
      stream.mediaconvert_job_id ? new MediaConvertJobId(stream.mediaconvert_job_id) : null,
      StreamPeriod.create(stream.started_at, stream.ended_at),
      stream.created_at,
      stream.updated_at
    );
  }

  static toPersistence(stream: Stream): StreamSelect {
    return {
      id: stream.id.value,
      channel_id: stream.channelId.value,
      title: stream.title.value,
      description: stream.description.value,
      status: stream.status.value,
      thumbnail_key: stream.thumbnailKey?.value ?? null,
      thumbnail_placeholder: stream.thumbnailPlaceholder,
      likes_count: stream.likesCount?.value ?? null,
      ivs_stream_id: stream.ivsStreamId?.value ?? null,
      recording_key: stream.recordingKey?.value ?? null,
      recording_status: stream.recordingStatus?.value ?? null,
      duration_ms: stream.durationMs?.value ?? null,
      mediaconvert_job_id: stream.mediaConvertJobId?.value ?? null,
      started_at: stream.period.startedAt,
      ended_at: stream.period.endedAt,
      created_at: stream.createdAt,
      updated_at: stream.updatedAt
    };
  }
}
