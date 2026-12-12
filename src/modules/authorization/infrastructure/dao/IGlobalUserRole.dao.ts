export interface IGlobalUserRoleDao {
  find(userId: string, globalRoleId: string): Promise<boolean>;
  grant(userId: string, globalRoleId: string): Promise<void>;
  listRoleIds(userId: string): Promise<string[]>;
  revoke(userId: string, globalRoleId: string): Promise<boolean>;
}
