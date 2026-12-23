import { eq, inArray } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { channels } from '@/infrastructure/db/schema/streaming/core/channels';

import { ChannelInsert, ChannelSelect, IChannelDao } from './IChannel.dao';

export class ChannelDao implements IChannelDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async change(id: string, decide: (channel: ChannelSelect) => Promise<ChannelSelect>) {
    return this.db.transaction(async (tx) => {
      // Not `update`: that would also block new streams, which refer to the channel.
      const [current] = await tx.select().from(channels).where(eq(channels.id, id)).for('no key update');
      if (!current) {
        return null;
      }
      const [changed] = await tx
        .update(channels)
        .set(await decide(current))
        .where(eq(channels.id, id))
        .returning();
      return changed ?? null;
    });
  }

  async findById(id: string) {
    const [channel] = await this.db.select().from(channels).where(eq(channels.id, id));
    return channel ?? null;
  }

  async findByIds(ids: string[]) {
    return this.db.select().from(channels).where(inArray(channels.id, ids));
  }

  async findByOwnerId(ownerId: string) {
    const [channel] = await this.db.select().from(channels).where(eq(channels.owner_id, ownerId));
    return channel ?? null;
  }

  async save(channel: ChannelInsert) {
    const [channelPersistence] = await this.db.insert(channels).values(channel).returning();
    if (!channelPersistence) {
      throw new Error('Failed to save channel');
    }
    return channelPersistence;
  }
}
