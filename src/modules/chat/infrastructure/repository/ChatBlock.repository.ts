import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { ChatBlockMapper } from '@/shared/mappers/ChatBlockMapper';

import { ChatBlock } from '../../domain/entities/ChatBlock';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { IChatBlockDao } from '../dao/IChatBlock.dao';

export class ChatBlockRepository implements IChatBlockRepository {
  constructor(private readonly chatBlockDao: IChatBlockDao) {}

  async find(channelId: ChannelId, userId: UserId) {
    const row = await this.chatBlockDao.findActive(channelId.value, userId.value, new Date());
    return row ? ChatBlockMapper.toDomain(row) : null;
  }

  async findByChannel(channelId: ChannelId) {
    const rows = await this.chatBlockDao.findActiveByChannel(channelId.value, new Date());
    return rows.map((row) => ChatBlockMapper.toDomain(row));
  }

  async remove(channelId: ChannelId, userId: UserId) {
    return this.chatBlockDao.delete(channelId.value, userId.value, new Date());
  }

  async save(block: ChatBlock) {
    await this.chatBlockDao.upsert(ChatBlockMapper.toPersistence(block));
  }
}
