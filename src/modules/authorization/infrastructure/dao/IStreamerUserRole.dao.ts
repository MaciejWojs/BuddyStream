import { type UserSelect } from '@/modules/users/infrastructure/dao/IUser.dao';

export interface IStreamerUserRoleDao {
  grant(streamerId: string, userId: string, streamerRoleId: string): Promise<boolean>;
  listRoleIds(streamerId: string, userId: string): Promise<string[]>;
  listUsers(streamerId: string, streamerRoleId: string): Promise<UserSelect[]>;
  revoke(streamerId: string, userId: string, streamerRoleId: string): Promise<boolean>;
}
