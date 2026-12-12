import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IGlobalRoleRepository } from '../../domain/repositories/IGlobalRole.repository';
import { IGlobalRolePermissionRepository } from '../../domain/repositories/IGlobalRolePermission.repository';
import { IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';

export class GrantGlobalRolePermission {
  constructor(
    private readonly globalRolePermissionRepository: IGlobalRolePermissionRepository,
    private readonly globalRoleRepository: IGlobalRoleRepository,
    private readonly permissionRepository: IPermissionRepository
  ) {}

  async execute(globalRoleId: GlobalRoleId, permissionId: PermissionId) {
    const [role, permission] = await Promise.all([
      this.globalRoleRepository.findById(globalRoleId),
      this.permissionRepository.findById(permissionId)
    ]);
    if (!role) {
      throw new AuthorizationError('role.global.not_found');
    }
    if (!permission) {
      throw new AuthorizationError('permission.not_found');
    }

    const alreadyGranted = await this.globalRolePermissionRepository.find(globalRoleId, permissionId);
    if (alreadyGranted) {
      throw new AuthorizationError('role.permission.already_granted');
    }
    await this.globalRolePermissionRepository.grant(globalRoleId, permissionId);
  }
}
