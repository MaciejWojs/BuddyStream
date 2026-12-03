import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { StreamMapper } from '@/shared/mappers/StreamMapper';

import { Stream } from '../../domain/entities/Stream';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { IStreamDao } from '../dao/IStream.dao';

export class StreamRepository implements IStreamRepository {
  constructor(private readonly streamDao: IStreamDao) {
    this.streamDao = streamDao;
  }

  async findActiveByChannelId(channelId: ChannelId) {
    const streamPersistence = await this.streamDao.findActiveByChannelId(channelId.value);
    if (!streamPersistence) {
      return null;
    }
    return StreamMapper.toDomain(streamPersistence);
  }

  async findById(id: StreamId) {
    const streamPersistence = await this.streamDao.findById(id.value);
    if (!streamPersistence) {
      return null;
    }
    return StreamMapper.toDomain(streamPersistence);
  }

  async save(stream: Stream) {
    const persistence = StreamMapper.toPersistence(stream);
    const existing = await this.streamDao.findById(stream.id.value);
    if (existing) {
      await this.streamDao.update(persistence);
      return;
    }
    await this.streamDao.create(persistence);
  }
}
