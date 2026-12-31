import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Channel } from '../../domain/entities/Channel';
import { ChannelError } from '../../domain/errors/ChannelErrors';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { ChannelId } from '../../domain/value-objects/ChannelId';
import { IChannelDao } from '../dao/IChannel.dao';
import { ChannelMapper } from '../mappers/Channel.mapper';

export class ChannelRepository implements IChannelRepository {
  constructor(private readonly channelDao: IChannelDao) {
    this.channelDao = channelDao;
  }

  async change(id: ChannelId, decide: (channel: Channel) => Promise<Channel>) {
    const row = await this.channelDao.change(id.value, async (current) =>
      ChannelMapper.toPersistence(await decide(ChannelMapper.toDomain(current)))
    );
    if (!row) {
      throw new ChannelError('channel.not_found');
    }
    return ChannelMapper.toDomain(row);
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

  async findByIdsOrArns(ids: ChannelId[], arns: string[]) {
    const rows = await this.channelDao.findByIdsOrArns(
      ids.map((id) => id.value),
      arns
    );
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
    const saved = await this.channelDao.save(ChannelMapper.toPersistence(channel));
    if (!saved) {
      throw new ChannelError('channel.already_exists');
    }
  }
}
