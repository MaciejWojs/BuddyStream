import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IGlobalRolePermissionRepository } from '../../domain/repositories/IGlobalRolePermission.repository';
import { IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { GetGlobalUserRoles } from './GetGlobalUserRoles';

/** The codes that the user has on the whole platform, without repeats. */
export class ListGlobalPermissions {
  constructor(
    private readonly getGlobalUserRoles: GetGlobalUserRoles,
    private readonly permissionRepository: IPermissionRepository,
    private readonly globalRolePermissionRepository: IGlobalRolePermissionRepository
  ) {}

  async execute(userId: UserId) {
    const roles = await this.getGlobalUserRoles.execute(userId);
    const ids = await Promise.all(roles.map((role) => this.globalRolePermissionRepository.listPermissionIds(role.id)));
    const permissions = await Promise.all(ids.flat().map((id) => this.permissionRepository.findById(id)));
    return [...new Set(permissions.flatMap((permission) => permission?.code.value ?? []))].sort();
  }
}
