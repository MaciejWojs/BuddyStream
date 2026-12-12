import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { IStreamerRolePermissionRepository } from '../../domain/repositories/IStreamerRolePermission.repository';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { StreamerRoleId } from '../../domain/value-objects/roles/StreamerRoleId';

export class GrantStreamerRolePermission {
  constructor(
    private readonly permissionRepository: IPermissionRepository,
    private readonly streamerRolePermissionRepository: IStreamerRolePermissionRepository,
    private readonly streamerRoleRepository: IStreamerRoleRepository
  ) {}

  async execute(streamerRoleId: StreamerRoleId, permissionId: PermissionId) {
    const [role, permission] = await Promise.all([
      this.streamerRoleRepository.findById(streamerRoleId),
      this.permissionRepository.findById(permissionId)
    ]);
    if (!role) {
      throw new AuthorizationError('role.streamer.not_found');
    }
    if (!permission) {
      throw new AuthorizationError('permission.not_found');
    }

    const alreadyGranted = await this.streamerRolePermissionRepository.find(streamerRoleId, permissionId);
    if (alreadyGranted) {
      throw new AuthorizationError('role.permission.already_granted');
    }
    await this.streamerRolePermissionRepository.grant(streamerRoleId, permissionId);
  }
}
