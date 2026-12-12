import { PermissionMapper } from '@/shared/mappers/PermissionMapper';

import { Permission } from '../../domain/entities/Permission';
import { IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { type IPermissionDao } from '../dao/IPermission.dao';

export class PermissionRepository implements IPermissionRepository {
  constructor(private readonly permissionDao: IPermissionDao) {}

  async findById(id: PermissionId) {
    const permission = await this.permissionDao.findById(id.value);
    return permission ? PermissionMapper.toDomain(permission) : null;
  }

  async save(permission: Permission) {
    const existingPermission = await this.findById(permission.id);
    const permissionPersistence = PermissionMapper.toPersistence(permission);
    if (existingPermission) {
      await this.permissionDao.update(permissionPersistence);
    } else {
      await this.permissionDao.create(permissionPersistence);
    }
  }
}
