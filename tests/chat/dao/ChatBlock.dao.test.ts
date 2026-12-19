import {
  type ChatBlockInsert,
  type ChatBlockSelect,
  IChatBlockDao
} from '@/modules/chat/infrastructure/dao/IChatBlock.dao';

export class ChatBlockDaoTest implements IChatBlockDao {
  private readonly blocks = new Map<string, ChatBlockSelect>();

  async delete(channelId: string, userId: string, now: Date) {
    const active = await this.findActive(channelId, userId, now);
    this.blocks.delete(`${channelId}:${userId}`);
    return active !== null;
  }

  async findActive(channelId: string, userId: string, now: Date) {
    const row = this.blocks.get(`${channelId}:${userId}`);
    return row && row.expires_at > now ? { ...row } : null;
  }

  async findActiveByChannel(channelId: string, now: Date) {
    return [...this.blocks.values()]
      .filter((row) => row.channel_id === channelId && row.expires_at > now)
      .sort((left, right) => left.expires_at.getTime() - right.expires_at.getTime())
      .map((row) => ({ ...row }));
  }

  async upsert(block: ChatBlockInsert) {
    this.blocks.set(`${block.channel_id}:${block.user_id}`, {
      ...block,
      created_at: block.created_at ?? new Date(),
      updated_at: block.updated_at ?? null
    });
  }
}
