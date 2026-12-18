import { type IRefreshTokenDao } from '@/modules/auth/infrastructure/dao/IRefreshToken.dao';
import { type IGlobalRoleDao } from '@/modules/authorization/infrastructure/dao/IGlobalRole.dao';
import { type IGlobalRolePermissionDao } from '@/modules/authorization/infrastructure/dao/IGlobalRolePermission.dao';
import { type IGlobalUserRoleDao } from '@/modules/authorization/infrastructure/dao/IGlobalUserRole.dao';
import { type IPermissionDao } from '@/modules/authorization/infrastructure/dao/IPermission.dao';
import { type IStreamerRoleDao } from '@/modules/authorization/infrastructure/dao/IStreamerRole.dao';
import { type IStreamerRolePermissionDao } from '@/modules/authorization/infrastructure/dao/IStreamerRolePermission.dao';
import { type IStreamerUserRoleDao } from '@/modules/authorization/infrastructure/dao/IStreamerUserRole.dao';
import { type IChannelDao } from '@/modules/channels/infrastructure/dao/IChannel.dao';
import { type IChatBlockDao } from '@/modules/chat/infrastructure/dao/IChatBlock.dao';
import { type IChatMessageDao } from '@/modules/chat/infrastructure/dao/IChatMessage.dao';
import { type IChatMessageEditDao } from '@/modules/chat/infrastructure/dao/IChatMessageEdit.dao';
import { type IFollowDao } from '@/modules/follows/infrastructure/dao/IFollow.dao';
import { type IStreamDao } from '@/modules/streams/infrastructure/dao/IStream.dao';
import { type IUserDao } from '@/modules/users/infrastructure/dao/IUser.dao';

export interface IDbDaoFactory {
  channelDao(): IChannelDao;
  chatBlockDao(): IChatBlockDao;
  chatMessageDao(): IChatMessageDao;
  chatMessageEditDao(): IChatMessageEditDao;
  followDao(): IFollowDao;
  globalRoleDao(): IGlobalRoleDao;
  globalRolePermissionDao(): IGlobalRolePermissionDao;
  globalUserRoleDao(): IGlobalUserRoleDao;
  permissionDao(): IPermissionDao;
  refreshTokenDao(): IRefreshTokenDao;
  streamDao(): IStreamDao;
  streamerRoleDao(): IStreamerRoleDao;
  streamerRolePermissionDao(): IStreamerRolePermissionDao;
  streamerUserRoleDao(): IStreamerUserRoleDao;
  userDao(): IUserDao;
}
