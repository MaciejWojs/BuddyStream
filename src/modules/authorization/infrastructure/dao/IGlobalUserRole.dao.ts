export interface IGlobalUserRoleDao {
  grant(userId: string, globalRoleId: string): Promise<boolean>;
  listRoleIds(userId: string): Promise<string[]>;
  revoke(userId: string, globalRoleId: string): Promise<boolean>;
}
