import { type IAlertSettingsDao } from '@/modules/alerts/infrastructure/dao/IAlertSettings.dao';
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
import { type IDiscoveryDao } from '@/modules/discovery/infrastructure/dao/IDiscovery.dao';
import { type IFollowDao } from '@/modules/follows/infrastructure/dao/IFollow.dao';
import { type INotificationDao } from '@/modules/notifications/infrastructure/dao/INotification.dao';
import { type IUserSettingsDao } from '@/modules/settings/infrastructure/IUserSettings.dao';
import { type IStatisticsDao } from '@/modules/statistics/infrastructure/dao/IStatistics.dao';
import { type IStreamDao } from '@/modules/streams/infrastructure/dao/IStream.dao';
import { type IUserDao } from '@/modules/users/infrastructure/dao/IUser.dao';

export interface IDbDaoFactory {
  channelDao(): IChannelDao;
  alertSettingsDao(): IAlertSettingsDao;
  chatBlockDao(): IChatBlockDao;
  chatMessageDao(): IChatMessageDao;
  discoveryDao(): IDiscoveryDao;
  followDao(): IFollowDao;
  globalRoleDao(): IGlobalRoleDao;
  globalRolePermissionDao(): IGlobalRolePermissionDao;
  globalUserRoleDao(): IGlobalUserRoleDao;
  notificationDao(): INotificationDao;
  userSettingsDao(): IUserSettingsDao;
  permissionDao(): IPermissionDao;
  refreshTokenDao(): IRefreshTokenDao;
  statisticsDao(): IStatisticsDao;
  streamDao(): IStreamDao;
  streamerRoleDao(): IStreamerRoleDao;
  streamerRolePermissionDao(): IStreamerRolePermissionDao;
  streamerUserRoleDao(): IStreamerUserRoleDao;
  /** Everything `work` does through the given factory is saved together or not at all. */
  transaction<T>(work: (dao: IDbDaoFactory) => Promise<T>): Promise<T>;
  userDao(): IUserDao;
}
