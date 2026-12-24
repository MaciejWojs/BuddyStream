import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { UserMapper } from '@/modules/users/infrastructure/mappers/User.mapper';

import { IStreamerUserRoleRepository } from '../../domain/repositories/IStreamerUserRole.repository';
import { StreamerRoleId } from '../../domain/value-objects/roles/StreamerRoleId';
import { type IStreamerUserRoleDao } from '../dao/IStreamerUserRole.dao';

export class StreamerUserRoleRepository implements IStreamerUserRoleRepository {
  constructor(private readonly streamerUserRoleDao: IStreamerUserRoleDao) {}

  async grant(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId) {
    return this.streamerUserRoleDao.grant(streamerId.value, userId.value, streamerRoleId.value);
  }

  async listRoleIds(streamerId: UserId, userId: UserId) {
    const ids = await this.streamerUserRoleDao.listRoleIds(streamerId.value, userId.value);
    return ids.map((id) => new StreamerRoleId(id));
  }

  async listUsers(streamerId: UserId, streamerRoleId: StreamerRoleId) {
    const rows = await this.streamerUserRoleDao.listUsers(streamerId.value, streamerRoleId.value);
    return rows.map((row) => UserMapper.toDomain(row));
  }

  async revoke(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId) {
    return this.streamerUserRoleDao.revoke(streamerId.value, userId.value, streamerRoleId.value);
  }
}
