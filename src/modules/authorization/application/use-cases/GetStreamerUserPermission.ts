import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Permission } from '../../domain/entities/Permission';
import { IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { IStreamerRolePermissionRepository } from '../../domain/repositories/IStreamerRolePermission.repository';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { GetStreamerUserRoles } from './GetStreamerUserRoles';

export class GetStreamerUserPermission {
  constructor(
    private readonly getStreamerUserRoles: GetStreamerUserRoles,
    private readonly permissionRepository: IPermissionRepository,
    private readonly streamerRolePermissionRepository: IStreamerRolePermissionRepository
  ) {}

  async execute(userId: UserId, streamerId: UserId, code: PermissionCode): Promise<Permission | null> {
    const permission = await this.permissionRepository.findByCode(code);
    if (!permission) {
      return null;
    }

    const roles = await this.getStreamerUserRoles.execute(userId, streamerId);
    const grants = await Promise.all(
      roles.map((role) => this.streamerRolePermissionRepository.find(role.id, permission.id))
    );
    return grants.some(Boolean) ? permission : null;
  }
}
