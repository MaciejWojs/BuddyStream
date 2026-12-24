import { PermissionId } from '../value-objects/permissions/PermissionId';
import { StreamerRoleId } from '../value-objects/roles/StreamerRoleId';

export interface IStreamerRolePermissionRepository {
  find(streamerRoleId: StreamerRoleId, permissionId: PermissionId): Promise<boolean>;
  grant(streamerRoleId: StreamerRoleId, permissionId: PermissionId): Promise<boolean>;
  revoke(streamerRoleId: StreamerRoleId, permissionId: PermissionId): Promise<boolean>;
}
