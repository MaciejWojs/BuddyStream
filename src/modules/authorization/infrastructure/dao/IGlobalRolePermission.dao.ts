export interface IGlobalRolePermissionDao {
  find(globalRoleId: string, permissionId: string): Promise<boolean>;
  grant(globalRoleId: string, permissionId: string): Promise<boolean>;
  listPermissionIds(globalRoleId: string): Promise<string[]>;
  revoke(globalRoleId: string, permissionId: string): Promise<boolean>;
}
