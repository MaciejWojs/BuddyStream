import { PermissionId } from '../value-objects/permissions/PermissionId';
import { GlobalRoleId } from '../value-objects/roles/GlobalRoleId';

export interface IGlobalRolePermissionRepository {
  find(globalRoleId: GlobalRoleId, permissionId: PermissionId): Promise<boolean>;
  grant(globalRoleId: GlobalRoleId, permissionId: PermissionId): Promise<boolean>;
  listPermissionIds(globalRoleId: GlobalRoleId): Promise<PermissionId[]>;
  revoke(globalRoleId: GlobalRoleId, permissionId: PermissionId): Promise<boolean>;
}
