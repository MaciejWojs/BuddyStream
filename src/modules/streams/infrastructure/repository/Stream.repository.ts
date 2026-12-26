import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { IvsStreamId } from '../../domain/value-objects/IvsStreamId';
import { StreamId } from '../../domain/value-objects/StreamId';
import { IStreamDao } from '../dao/IStream.dao';
import { StreamMapper } from '../mappers/Stream.mapper';

export class StreamRepository implements IStreamRepository {
  constructor(private readonly streamDao: IStreamDao) {
    this.streamDao = streamDao;
  }

  async change(id: StreamId, decide: (stream: Stream) => Stream) {
    const row = await this.streamDao.change(id.value, (current) =>
      StreamMapper.toPersistence(decide(StreamMapper.toDomain(current)))
    );
    if (!row) {
      throw new StreamError('stream.not_found');
    }
    return StreamMapper.toDomain(row);
  }

  async deleteReady(id: StreamId) {
    return this.streamDao.deleteReady(id.value);
  }

  async findActive() {
    const rows = await this.streamDao.findActive();
    return rows.map((row) => StreamMapper.toDomain(row));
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

  async findWithoutRecording() {
    const rows = await this.streamDao.findWithoutRecording();
    return rows.map((row) => StreamMapper.toDomain(row));
  }

  async hasIvsStream(ivsStreamId: IvsStreamId) {
    return this.streamDao.hasIvsStream(ivsStreamId.value);
  }

  async save(stream: Stream) {
    const persistence = StreamMapper.toPersistence(stream);
    const existing = await this.streamDao.findById(stream.id.value);
    if (existing) {
      await this.streamDao.update(persistence);
      return;
    }
    const created = await this.streamDao.create(persistence);
    if (!created) {
      throw new StreamError('stream.already_active');
    }
  }
}
