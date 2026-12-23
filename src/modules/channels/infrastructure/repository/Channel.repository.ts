import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { ChannelMapper } from '@/shared/mappers/ChannelMapper';

import { Channel } from '../../domain/entities/Channel';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { ChannelId } from '../../domain/value-objects/ChannelId';
import { IChannelDao } from '../dao/IChannel.dao';

export class ChannelRepository implements IChannelRepository {
  constructor(private readonly channelDao: IChannelDao) {
    this.channelDao = channelDao;
  }

  async findById(id: ChannelId) {
    const channelPersistence = await this.channelDao.findById(id.value);
    if (!channelPersistence) {
      return null;
    }
    return ChannelMapper.toDomain(channelPersistence);
  }

  async findByIds(ids: ChannelId[]) {
    const rows = await this.channelDao.findByIds(ids.map((id) => id.value));
    return rows.map((row) => ChannelMapper.toDomain(row));
  }

  async findByOwnerId(ownerId: UserId) {
    const channelPersistence = await this.channelDao.findByOwnerId(ownerId.value);
    if (!channelPersistence) {
      return null;
    }
    return ChannelMapper.toDomain(channelPersistence);
  }

  async save(channel: Channel) {
    await this.channelDao.save(ChannelMapper.toPersistence(channel));
  }
}
