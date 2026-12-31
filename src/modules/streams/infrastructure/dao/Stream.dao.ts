import { and, desc, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { isActiveStatus, streams } from '@/infrastructure/db/schema/streaming/core/streams';

import { RecordingStatus } from '../../domain/value-objects/RecordingStatus';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';
import { IStreamDao, StreamInsert, StreamSelect } from './IStream.dao';

const isActive = isActiveStatus(streams.status);

export class StreamDao implements IStreamDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async change(id: string, decide: (stream: StreamSelect) => StreamSelect) {
    return this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(streams).where(eq(streams.id, id)).for('update');
      if (!current) {
        return null;
      }
      const [changed] = await tx.update(streams).set(decide(current)).where(eq(streams.id, id)).returning();
      return changed ?? null;
    });
  }

  async create(stream: StreamInsert) {
    const [row] = await this.db.insert(streams).values(stream).onConflictDoNothing().returning();
    return row ?? null;
  }

  async deleteReady(id: string) {
    const deleted = await this.db
      .delete(streams)
      .where(and(eq(streams.id, id), eq(streams.status, StreamStatus.READY.value)))
      .returning({ id: streams.id });
    return deleted.length > 0;
  }

  async findActive() {
    return this.db.select().from(streams).where(isActive);
  }

  async findActiveByChannelId(channelId: string) {
    const [stream] = await this.db
      .select()
      .from(streams)
      .where(and(eq(streams.channel_id, channelId), isActive));
    return stream ?? null;
  }

  async findById(id: string) {
    const [stream] = await this.db.select().from(streams).where(eq(streams.id, id));
    return stream ?? null;
  }

  async findLastEnded(channelId: string) {
    const [stream] = await this.db
      .select()
      .from(streams)
      .where(and(eq(streams.channel_id, channelId), eq(streams.status, StreamStatus.ENDED.value)))
      .orderBy(desc(streams.ended_at))
      .limit(1);
    return stream ?? null;
  }

  async findWithoutRecording() {
    return this.db.select().from(streams).where(eq(streams.recording_status, RecordingStatus.PROCESSING.value));
  }

  async update(stream: StreamSelect) {
    const [streamPersistence] = await this.db.update(streams).set(stream).where(eq(streams.id, stream.id)).returning();
    if (!streamPersistence) {
      throw new Error('Failed to save stream');
    }
    return streamPersistence;
  }
}
