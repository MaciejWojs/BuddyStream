export interface IGlobalRolePermissionDao {
  find(globalRoleId: string, permissionId: string): Promise<boolean>;
  grant(globalRoleId: string, permissionId: string): Promise<void>;
  revoke(globalRoleId: string, permissionId: string): Promise<boolean>;
}
