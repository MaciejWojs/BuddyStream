import { IStreamerRolePermissionRepository } from '../../domain/repositories/IStreamerRolePermission.repository';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { StreamerRoleId } from '../../domain/value-objects/roles/StreamerRoleId';
import { type IStreamerRolePermissionDao } from '../dao/IStreamerRolePermission.dao';

export class StreamerRolePermissionRepository implements IStreamerRolePermissionRepository {
  constructor(private readonly streamerRolePermissionDao: IStreamerRolePermissionDao) {}

  async find(streamerRoleId: StreamerRoleId, permissionId: PermissionId) {
    return this.streamerRolePermissionDao.find(streamerRoleId.value, permissionId.value);
  }

  async grant(streamerRoleId: StreamerRoleId, permissionId: PermissionId) {
    return this.streamerRolePermissionDao.grant(streamerRoleId.value, permissionId.value);
  }

  async revoke(streamerRoleId: StreamerRoleId, permissionId: PermissionId) {
    return this.streamerRolePermissionDao.revoke(streamerRoleId.value, permissionId.value);
  }
}
