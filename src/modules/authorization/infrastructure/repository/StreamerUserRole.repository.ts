import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IStreamerUserRoleRepository } from '../../domain/repositories/IStreamerUserRole.repository';
import { StreamerRoleId } from '../../domain/value-objects/roles/StreamerRoleId';
import { type IStreamerUserRoleDao } from '../dao/IStreamerUserRole.dao';

export class StreamerUserRoleRepository implements IStreamerUserRoleRepository {
  constructor(private readonly streamerUserRoleDao: IStreamerUserRoleDao) {}

  async find(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId) {
    return this.streamerUserRoleDao.find(streamerId.value, userId.value, streamerRoleId.value);
  }

  async grant(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId) {
    await this.streamerUserRoleDao.grant(streamerId.value, userId.value, streamerRoleId.value);
  }

  async revoke(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId) {
    return this.streamerUserRoleDao.revoke(streamerId.value, userId.value, streamerRoleId.value);
  }
}
