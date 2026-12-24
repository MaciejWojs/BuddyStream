export interface IStreamerUserRoleDao {
  grant(streamerId: string, userId: string, streamerRoleId: string): Promise<boolean>;
  listRoleIds(streamerId: string, userId: string): Promise<string[]>;
  revoke(streamerId: string, userId: string, streamerRoleId: string): Promise<boolean>;
}
