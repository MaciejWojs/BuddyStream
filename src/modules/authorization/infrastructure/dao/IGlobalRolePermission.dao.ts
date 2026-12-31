export interface IGlobalRolePermissionDao {
  find(globalRoleId: string, permissionId: string): Promise<boolean>;
  grant(globalRoleId: string, permissionId: string): Promise<boolean>;
  revoke(globalRoleId: string, permissionId: string): Promise<boolean>;
}
