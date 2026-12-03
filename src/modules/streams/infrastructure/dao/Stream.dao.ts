import { and, eq, or } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { streams } from '@/infrastructure/db/schema/streaming/core/streams';

import { IStreamDao, StreamInsert, StreamSelect } from './IStream.dao';

export class StreamDao implements IStreamDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async create(stream: StreamInsert) {
    const [streamPersistence] = await this.db.insert(streams).values(stream).returning();
    if (!streamPersistence) {
      throw new Error('Failed to save stream');
    }
    return streamPersistence;
  }

  async findActiveByChannelId(channelId: string) {
    const [stream] = await this.db
      .select()
      .from(streams)
      .where(and(eq(streams.channel_id, channelId), or(eq(streams.status, 'ready'), eq(streams.status, 'live'))));
    return stream ?? null;
  }

  async findById(id: string) {
    const [stream] = await this.db.select().from(streams).where(eq(streams.id, id));
    return stream ?? null;
  }

  async update(stream: StreamSelect) {
    const [streamPersistence] = await this.db.update(streams).set(stream).where(eq(streams.id, stream.id)).returning();
    if (!streamPersistence) {
      throw new Error('Failed to save stream');
    }
    return streamPersistence;
  }
}
