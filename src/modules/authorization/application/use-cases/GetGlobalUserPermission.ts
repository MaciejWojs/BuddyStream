import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Permission } from '../../domain/entities/Permission';
import { IGlobalRolePermissionRepository } from '../../domain/repositories/IGlobalRolePermission.repository';
import { IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { GetGlobalUserRoles } from './GetGlobalUserRoles';

export class GetGlobalUserPermission {
  constructor(
    private readonly getGlobalUserRoles: GetGlobalUserRoles,
    private readonly permissionRepository: IPermissionRepository,
    private readonly globalRolePermissionRepository: IGlobalRolePermissionRepository
  ) {}

  async execute(userId: UserId, code: PermissionCode): Promise<Permission | null> {
    const permission = await this.permissionRepository.findByCode(code);
    if (!permission) {
      return null;
    }

    const roles = await this.getGlobalUserRoles.execute(userId);
    const grants = await Promise.all(
      roles.map((role) => this.globalRolePermissionRepository.find(role.id, permission.id))
    );
    return grants.some(Boolean) ? permission : null;
  }
}
