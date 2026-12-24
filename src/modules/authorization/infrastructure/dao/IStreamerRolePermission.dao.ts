export interface IStreamerRolePermissionDao {
  find(streamerRoleId: string, permissionId: string): Promise<boolean>;
  grant(streamerRoleId: string, permissionId: string): Promise<boolean>;
  revoke(streamerRoleId: string, permissionId: string): Promise<boolean>;
}
