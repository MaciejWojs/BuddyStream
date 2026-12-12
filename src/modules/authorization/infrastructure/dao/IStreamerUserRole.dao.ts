export interface IStreamerUserRoleDao {
  find(streamerId: string, userId: string, streamerRoleId: string): Promise<boolean>;
  grant(streamerId: string, userId: string, streamerRoleId: string): Promise<void>;
  listRoleIds(streamerId: string, userId: string): Promise<string[]>;
  revoke(streamerId: string, userId: string, streamerRoleId: string): Promise<boolean>;
}
