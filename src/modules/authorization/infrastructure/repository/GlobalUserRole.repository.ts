import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IGlobalUserRoleRepository } from '../../domain/repositories/IGlobalUserRole.repository';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';
import { type IGlobalUserRoleDao } from '../dao/IGlobalUserRole.dao';

export class GlobalUserRoleRepository implements IGlobalUserRoleRepository {
  constructor(private readonly globalUserRoleDao: IGlobalUserRoleDao) {}

  async grant(userId: UserId, globalRoleId: GlobalRoleId) {
    return this.globalUserRoleDao.grant(userId.value, globalRoleId.value);
  }

  async listPermissionCodes(userId: UserId) {
    const codes = await this.globalUserRoleDao.listPermissionCodes(userId.value);
    return codes.map((code) => new PermissionCode(code));
  }

  async listRoleIds(userId: UserId) {
    const ids = await this.globalUserRoleDao.listRoleIds(userId.value);
    return ids.map((id) => new GlobalRoleId(id));
  }

  async revoke(userId: UserId, globalRoleId: GlobalRoleId) {
    return this.globalUserRoleDao.revoke(userId.value, globalRoleId.value);
  }
}
