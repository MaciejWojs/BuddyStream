import { type DatabaseClient, db as database } from '@/infrastructure/db/client';
import { AlertSettingsDao } from '@/modules/alerts/infrastructure/dao/AlertSettings.dao';
import { RefreshTokenDao } from '@/modules/auth/infrastructure/dao/RefreshToken.dao';
import { GlobalRoleDao } from '@/modules/authorization/infrastructure/dao/GlobalRole.dao';
import { GlobalRolePermissionDao } from '@/modules/authorization/infrastructure/dao/GlobalRolePermission.dao';
import { GlobalUserRoleDao } from '@/modules/authorization/infrastructure/dao/GlobalUserRole.dao';
import { PermissionDao } from '@/modules/authorization/infrastructure/dao/Permission.dao';
import { StreamerRoleDao } from '@/modules/authorization/infrastructure/dao/StreamerRole.dao';
import { StreamerRolePermissionDao } from '@/modules/authorization/infrastructure/dao/StreamerRolePermission.dao';
import { StreamerUserRoleDao } from '@/modules/authorization/infrastructure/dao/StreamerUserRole.dao';
import { ChannelDao } from '@/modules/channels/infrastructure/dao/Channel.dao';
import { ChatBlockDao } from '@/modules/chat/infrastructure/dao/ChatBlock.dao';
import { ChatMessageDao } from '@/modules/chat/infrastructure/dao/ChatMessage.dao';
import { DiscoveryDao } from '@/modules/discovery/infrastructure/dao/Discovery.dao';
import { FollowDao } from '@/modules/follows/infrastructure/dao/Follow.dao';
import { NotificationDao } from '@/modules/notifications/infrastructure/dao/Notification.dao';
import { UserSettingsDao } from '@/modules/settings/infrastructure/UserSettings.dao';
import { StatisticsDao } from '@/modules/statistics/infrastructure/dao/Statistics.dao';
import { StreamDao } from '@/modules/streams/infrastructure/dao/Stream.dao';
import { UserDao } from '@/modules/users/infrastructure/dao/User.dao';

import { type IDbDaoFactory } from './IDbDaoFactory';

export class DbDaoFactory implements IDbDaoFactory {
  constructor(private readonly db: DatabaseClient = database) {}

  channelDao() {
    return new ChannelDao(this.db);
  }

  alertSettingsDao() {
    return new AlertSettingsDao(this.db);
  }

  chatBlockDao() {
    return new ChatBlockDao(this.db);
  }

  chatMessageDao() {
    return new ChatMessageDao(this.db);
  }

  discoveryDao() {
    return new DiscoveryDao(this.db);
  }

  followDao() {
    return new FollowDao(this.db);
  }

  globalRoleDao() {
    return new GlobalRoleDao(this.db);
  }

  globalRolePermissionDao() {
    return new GlobalRolePermissionDao(this.db);
  }

  globalUserRoleDao() {
    return new GlobalUserRoleDao(this.db);
  }

  notificationDao() {
    return new NotificationDao(this.db);
  }

  userSettingsDao() {
    return new UserSettingsDao(this.db);
  }

  permissionDao() {
    return new PermissionDao(this.db);
  }

  refreshTokenDao() {
    return new RefreshTokenDao(this.db);
  }

  statisticsDao() {
    return new StatisticsDao(this.db);
  }

  streamDao() {
    return new StreamDao(this.db);
  }

  streamerRoleDao() {
    return new StreamerRoleDao(this.db);
  }

  streamerRolePermissionDao() {
    return new StreamerRolePermissionDao(this.db);
  }

  streamerUserRoleDao() {
    return new StreamerUserRoleDao(this.db);
  }

  transaction<T>(work: (dao: IDbDaoFactory) => Promise<T>): Promise<T> {
    return this.db.transaction((tx) => work(new DbDaoFactory(tx)));
  }

  userDao() {
    return new UserDao(this.db);
  }
}
