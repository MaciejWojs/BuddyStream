export interface IGlobalUserRoleDao {
  grant(userId: string, globalRoleId: string): Promise<boolean>;
  listPermissionCodes(userId: string): Promise<string[]>;
  listRoleIds(userId: string): Promise<string[]>;
  revoke(userId: string, globalRoleId: string): Promise<boolean>;
}
