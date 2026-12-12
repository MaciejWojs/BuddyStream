import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IGlobalUserRoleRepository } from '../../domain/repositories/IGlobalUserRole.repository';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';
import { type IGlobalUserRoleDao } from '../dao/IGlobalUserRole.dao';

export class GlobalUserRoleRepository implements IGlobalUserRoleRepository {
  constructor(private readonly globalUserRoleDao: IGlobalUserRoleDao) {}

  async find(userId: UserId, globalRoleId: GlobalRoleId) {
    return this.globalUserRoleDao.find(userId.value, globalRoleId.value);
  }

  async grant(userId: UserId, globalRoleId: GlobalRoleId) {
    await this.globalUserRoleDao.grant(userId.value, globalRoleId.value);
  }

  async listRoleIds(userId: UserId) {
    const ids = await this.globalUserRoleDao.listRoleIds(userId.value);
    return ids.map((id) => new GlobalRoleId(id));
  }

  async revoke(userId: UserId, globalRoleId: GlobalRoleId) {
    return this.globalUserRoleDao.revoke(userId.value, globalRoleId.value);
  }
}
