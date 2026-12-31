import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IDiscoveryRepository, type RecordingFilter } from '../../domain/repositories/IDiscovery.repository';
import { IDiscoveryDao, type LiveStreamRow, type RecordingRow } from '../dao/IDiscovery.dao';

export class DiscoveryRepository implements IDiscoveryRepository {
  constructor(private readonly discoveryDao: IDiscoveryDao) {}

  findChannel(username: string) {
    return this.discoveryDao.findChannel(username);
  }

  findFollowed(followerId: UserId) {
    return this.discoveryDao.findFollowed(followerId.value);
  }

  async findLive() {
    const rows = await this.discoveryDao.findLive();
    return rows.map(toLiveStream);
  }

  async findLiveByOwner(ownerId: UserId) {
    const row = await this.discoveryDao.findLiveByOwner(ownerId.value);
    return row && toLiveStream(row);
  }

  async findOwnRecordings(ownerId: UserId, since: Date) {
    const rows = await this.discoveryDao.findOwnRecordings(ownerId.value, since);
    return rows.map(({ id, status, ...row }) => {
      if (!status) {
        throw new Error('Recording has no status');
      }
      return { ...row, id: new StreamId(id), status };
    });
  }

  async findRecording(id: StreamId, since: Date, viewerId?: UserId) {
    const row = await this.discoveryDao.findRecording(id.value, since, viewerId?.value);
    return row && toRecording(row);
  }

  async findRecordings(filter: RecordingFilter) {
    const rows = await this.discoveryDao.findRecordings({ ...filter, ownerId: filter.ownerId?.value });
    return rows.map(toRecording);
  }

  searchChannels(query: string, limit: number) {
    return this.discoveryDao.searchChannels(query, limit);
  }

  async searchLive(query: string) {
    const rows = await this.discoveryDao.searchLive(query);
    return rows.map(toLiveStream);
  }
}

function toLiveStream(row: LiveStreamRow) {
  if (!row.startedAt) {
    throw new Error('Live stream has no start');
  }
  return { ...row, id: new StreamId(row.id), startedAt: row.startedAt };
}

function toRecording(row: RecordingRow) {
  const { durationMs, key } = row;
  if (durationMs === null || key === null) {
    throw new Error('Ready recording has no file');
  }
  return { ...toLiveStream(row), durationMs, key };
}
