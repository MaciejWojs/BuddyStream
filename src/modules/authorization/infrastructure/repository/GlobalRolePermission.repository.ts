import { IGlobalRolePermissionRepository } from '../../domain/repositories/IGlobalRolePermission.repository';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';
import { type IGlobalRolePermissionDao } from '../dao/IGlobalRolePermission.dao';

export class GlobalRolePermissionRepository implements IGlobalRolePermissionRepository {
  constructor(private readonly globalRolePermissionDao: IGlobalRolePermissionDao) {}

  async find(globalRoleId: GlobalRoleId, permissionId: PermissionId) {
    return this.globalRolePermissionDao.find(globalRoleId.value, permissionId.value);
  }

  async grant(globalRoleId: GlobalRoleId, permissionId: PermissionId) {
    return this.globalRolePermissionDao.grant(globalRoleId.value, permissionId.value);
  }

  async revoke(globalRoleId: GlobalRoleId, permissionId: PermissionId) {
    return this.globalRolePermissionDao.revoke(globalRoleId.value, permissionId.value);
  }
}
