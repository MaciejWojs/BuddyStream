import { randomUUIDv7 } from 'bun';

import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { IStreamDao, type StreamInsert, type StreamSelect } from '@/modules/streams/infrastructure/dao/IStream.dao';

export class StreamDaoTest implements IStreamDao {
  private readonly activeByChannel = new Map<string, string>();

  private readonly byId = new Map<string, StreamSelect>();

  readonly rows: StreamSelect[] = [];

  private activeTaken(row: StreamSelect) {
    if (!StreamStatus.from(row.status).isActive) {
      return false;
    }
    const activeId = this.activeByChannel.get(row.channel_id);
    return activeId !== undefined && activeId !== row.id;
  }

  async change(id: string, decide: (stream: StreamSelect) => StreamSelect) {
    const current = this.byId.get(id);
    return current ? this.update(decide({ ...current })) : null;
  }

  private copy(row: StreamSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(stream: StreamInsert) {
    const row = this.materialize(stream);
    if (this.byId.has(row.id) || this.activeTaken(row)) {
      return null;
    }

    this.rows.push(row);
    this.byId.set(row.id, row);
    this.reindex(row);
    return { ...row };
  }

  async deleteReady(id: string) {
    const row = this.byId.get(id);
    if (row?.status !== 'ready') {
      return false;
    }
    this.rows.splice(this.rows.indexOf(row), 1);
    this.byId.delete(id);
    this.activeByChannel.delete(row.channel_id);
    return true;
  }

  async findActive() {
    return this.rows.filter((row) => StreamStatus.from(row.status).isActive).map((row) => ({ ...row }));
  }

  async findActiveByChannelId(channelId: string) {
    const id = this.activeByChannel.get(channelId);
    return this.copy(id ? this.byId.get(id) : undefined);
  }

  async findById(id: string) {
    return this.copy(this.byId.get(id));
  }

  async findLastEnded(channelId: string) {
    const ended = this.rows.filter((row) => row.channel_id === channelId && row.status === 'ended');
    return this.copy(ended.sort((left, right) => right.ended_at!.getTime() - left.ended_at!.getTime())[0]);
  }

  async findWithoutRecording() {
    return this.rows.filter((row) => row.recording_status === 'processing').map((row) => ({ ...row }));
  }

  private materialize(data: StreamInsert): StreamSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      channel_id: data.channel_id,
      title: data.title ?? 'Untitled Stream',
      description: data.description ?? 'Default stream description',
      status: data.status ?? 'ready',
      thumbnail_key: data.thumbnail_key ?? null,
      thumbnail_placeholder: data.thumbnail_placeholder ?? null,
      likes_count: data.likes_count ?? null,
      ivs_stream_id: data.ivs_stream_id ?? null,
      recording_key: data.recording_key ?? null,
      recording_status: data.recording_status ?? null,
      duration_ms: data.duration_ms ?? null,
      mediaconvert_job_id: data.mediaconvert_job_id ?? null,
      started_at: data.started_at ?? null,
      published_at: data.published_at ?? null,
      recording_published_at: data.recording_published_at ?? null,
      ended_at: data.ended_at ?? null,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  private reindex(row: StreamSelect) {
    const activeId = this.activeByChannel.get(row.channel_id);
    if (activeId === row.id) {
      this.activeByChannel.delete(row.channel_id);
    }
    if (StreamStatus.from(row.status).isActive) {
      this.activeByChannel.set(row.channel_id, row.id);
    }
  }

  async update(stream: StreamSelect) {
    const current = this.byId.get(stream.id);
    if (!current || this.activeTaken(stream)) {
      throw new Error('Failed to save stream');
    }

    const next = { ...stream };
    this.rows[this.rows.indexOf(current)] = next;
    this.byId.set(next.id, next);
    this.reindex(next);
    return { ...next };
  }
}
