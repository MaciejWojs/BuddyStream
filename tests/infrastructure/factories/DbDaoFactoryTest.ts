import { type IDbDaoFactory } from '@/infrastructure/factories/IDbDaoFactory';

import { AlertSettingsDaoTest } from '../../alerts/dao/AlertSettings.dao.test';
import { RefreshTokenDaoTest } from '../../auth/dao/RefreshToken.dao.test';
import { GlobalRoleDaoTest } from '../../authorization/dao/GlobalRole.dao.test';
import { GlobalRolePermissionDaoTest } from '../../authorization/dao/GlobalRolePermission.dao.test';
import { GlobalUserRoleDaoTest } from '../../authorization/dao/GlobalUserRole.dao.test';
import { PermissionDaoTest } from '../../authorization/dao/Permission.dao.test';
import { StreamerRoleDaoTest } from '../../authorization/dao/StreamerRole.dao.test';
import { StreamerRolePermissionDaoTest } from '../../authorization/dao/StreamerRolePermission.dao.test';
import { StreamerUserRoleDaoTest } from '../../authorization/dao/StreamerUserRole.dao.test';
import { ChannelDaoTest } from '../../channels/dao/Channel.dao.test';
import { ChatBlockDaoTest } from '../../chat/dao/ChatBlock.dao.test';
import { ChatMessageDaoTest } from '../../chat/dao/ChatMessage.dao.test';
import { DiscoveryDaoTest } from '../../discovery/dao/Discovery.dao.test';
import { FollowDaoTest } from '../../follows/dao/Follow.dao.test';
import { NotificationDaoTest } from '../../notifications/dao/Notification.dao.test';
import { UserSettingsDaoTest } from '../../settings/dao/UserSettings.dao.test';
import { StatisticsDaoTest } from '../../statistics/dao/Statistics.dao.test';
import { StreamDaoTest } from '../../streams/dao/Stream.dao.test';
import { UserDaoTest } from '../../users/dao/User.dao.test';

export class DbDaoFactoryTest implements IDbDaoFactory {
  private channels: ChannelDaoTest | undefined;

  private alertSettings: AlertSettingsDaoTest | undefined;

  private chatBlocks: ChatBlockDaoTest | undefined;

  private chatMessages: ChatMessageDaoTest | undefined;

  private follows: FollowDaoTest | undefined;

  private globalRolePermissions: GlobalRolePermissionDaoTest | undefined;

  private globalRoles: GlobalRoleDaoTest | undefined;

  private globalUserRoles: GlobalUserRoleDaoTest | undefined;

  private notifications: NotificationDaoTest | undefined;

  private permissions: PermissionDaoTest | undefined;

  private refreshTokens: RefreshTokenDaoTest | undefined;

  private streamerRolePermissions: StreamerRolePermissionDaoTest | undefined;

  private streamerRoles: StreamerRoleDaoTest | undefined;

  private streamerUserRoles: StreamerUserRoleDaoTest | undefined;

  private streams: StreamDaoTest | undefined;

  private users: UserDaoTest | undefined;

  private userSettings: UserSettingsDaoTest | undefined;

  channelDao() {
    this.channels ??= new ChannelDaoTest();
    return this.channels;
  }

  alertSettingsDao() {
    this.alertSettings ??= new AlertSettingsDaoTest();
    return this.alertSettings;
  }

  chatBlockDao() {
    this.chatBlocks ??= new ChatBlockDaoTest();
    return this.chatBlocks;
  }

  chatMessageDao() {
    this.chatMessages ??= new ChatMessageDaoTest();
    return this.chatMessages;
  }

  discoveryDao() {
    return new DiscoveryDaoTest(this.channelDao(), this.followDao(), this.streamDao(), this.userDao());
  }

  followDao() {
    this.follows ??= new FollowDaoTest();
    return this.follows;
  }

  globalRoleDao() {
    this.globalRoles ??= new GlobalRoleDaoTest();
    return this.globalRoles;
  }

  globalRolePermissionDao() {
    this.globalRolePermissions ??= new GlobalRolePermissionDaoTest();
    return this.globalRolePermissions;
  }

  globalUserRoleDao() {
    this.globalUserRoles ??= new GlobalUserRoleDaoTest(this.globalRolePermissionDao(), this.permissionDao());
    return this.globalUserRoles;
  }

  notificationDao() {
    this.notifications ??= new NotificationDaoTest(
      this.channelDao(),
      this.followDao(),
      this.userSettingsDao(),
      this.streamDao(),
      this.userDao()
    );
    return this.notifications;
  }

  userSettingsDao() {
    this.userSettings ??= new UserSettingsDaoTest();
    return this.userSettings;
  }

  permissionDao() {
    this.permissions ??= new PermissionDaoTest();
    return this.permissions;
  }

  refreshTokenDao() {
    this.refreshTokens ??= new RefreshTokenDaoTest();
    return this.refreshTokens;
  }

  statisticsDao() {
    return new StatisticsDaoTest(this.chatMessageDao(), this.streamDao(), this.userDao());
  }

  streamDao() {
    this.streams ??= new StreamDaoTest();
    return this.streams;
  }

  streamerRoleDao() {
    this.streamerRoles ??= new StreamerRoleDaoTest();
    return this.streamerRoles;
  }

  streamerRolePermissionDao() {
    this.streamerRolePermissions ??= new StreamerRolePermissionDaoTest();
    return this.streamerRolePermissions;
  }

  streamerUserRoleDao() {
    this.streamerUserRoles ??= new StreamerUserRoleDaoTest(this.userDao());
    return this.streamerUserRoles;
  }

  transaction<T>(work: (dao: IDbDaoFactory) => Promise<T>): Promise<T> {
    return work(this);
  }

  userDao() {
    this.users ??= new UserDaoTest();
    return this.users;
  }
}
