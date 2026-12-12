export interface IGlobalUserRoleDao {
  find(userId: string, globalRoleId: string): Promise<boolean>;
  grant(userId: string, globalRoleId: string): Promise<void>;
  revoke(userId: string, globalRoleId: string): Promise<boolean>;
}
