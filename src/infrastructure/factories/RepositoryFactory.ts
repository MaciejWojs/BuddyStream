import { type HashStore, memoryHashStore } from '@/infrastructure/key-value/HashStore';
import { type ExpiringStore, memoryExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { AlertQueue } from '@/modules/alerts/infrastructure/queue/AlertQueue';
import { AlertSettingsRepository } from '@/modules/alerts/infrastructure/repository/AlertSettings.repository';
import { RefreshTokenRepository } from '@/modules/auth/infrastructure/repository/RefreshToken.repository';
import { GlobalRoleRepository } from '@/modules/authorization/infrastructure/repository/GlobalRole.repository';
import { GlobalRolePermissionRepository } from '@/modules/authorization/infrastructure/repository/GlobalRolePermission.repository';
import { GlobalUserRoleRepository } from '@/modules/authorization/infrastructure/repository/GlobalUserRole.repository';
import { PermissionRepository } from '@/modules/authorization/infrastructure/repository/Permission.repository';
import { StreamerRoleRepository } from '@/modules/authorization/infrastructure/repository/StreamerRole.repository';
import { StreamerRolePermissionRepository } from '@/modules/authorization/infrastructure/repository/StreamerRolePermission.repository';
import { StreamerUserRoleRepository } from '@/modules/authorization/infrastructure/repository/StreamerUserRole.repository';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import {
  CachedChatBlockRepository,
  type ChatBlockCache
} from '@/modules/chat/infrastructure/repository/CachedChatBlock.repository';
import { ChatBlockRepository } from '@/modules/chat/infrastructure/repository/ChatBlock.repository';
import { ChatMessageRepository } from '@/modules/chat/infrastructure/repository/ChatMessage.repository';
import { ChatReactionRepository } from '@/modules/chat/infrastructure/repository/ChatReaction.repository';
import { DiscoveryRepository } from '@/modules/discovery/infrastructure/repository/Discovery.repository';
import { FollowRepository } from '@/modules/follows/infrastructure/repository/Follow.repository';
import { NotificationRepository } from '@/modules/notifications/infrastructure/repository/Notification.repository';
import { UserSettingsRepository } from '@/modules/settings/infrastructure/UserSettings.repository';
import { StatisticsRepository } from '@/modules/statistics/infrastructure/repository/Statistics.repository';
import { ViewerCountRepository } from '@/modules/statistics/infrastructure/repository/ViewerCount.repository';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import { UserRepository } from '@/modules/users/infrastructure/repository/User.repository';
import { type IImageJobs } from '@/shared/media/imageJobs';
import { ImageUploads } from '@/shared/media/ImageUploads';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { type Broadcasting } from '@/shared/video/Broadcasting';

import { type IDbDaoFactory } from './IDbDaoFactory';
import { type IRepositoryFactory } from './IRepositoryFactory';

export class RepositoryFactory implements IRepositoryFactory {
  private readonly store: ExpiringStore & HashStore;

  constructor(
    private readonly dao: IDbDaoFactory,
    private readonly media: IMediaStorage,
    private readonly imageJobs: IImageJobs,
    private readonly cache?: ChatBlockCache & ExpiringStore & HashStore,
    private readonly live?: Broadcasting
  ) {
    this.store = cache ?? { ...memoryHashStore(), ...memoryExpiringStore() };
  }

  alertQueue() {
    return new AlertQueue(this.store);
  }

  alertSettingsRepository() {
    return new AlertSettingsRepository(this.dao.alertSettingsDao());
  }

  broadcasting() {
    return this.live;
  }

  channelRepository() {
    return new ChannelRepository(this.dao.channelDao());
  }

  chatBlockRepository() {
    const repository = new ChatBlockRepository(this.dao.chatBlockDao());
    return this.cache ? new CachedChatBlockRepository(repository, this.cache) : repository;
  }

  chatMessageRepository() {
    return new ChatMessageRepository(this.dao.chatMessageDao());
  }

  chatReactionRepository() {
    return new ChatReactionRepository(this.store);
  }

  discoveryRepository() {
    return new DiscoveryRepository(this.dao.discoveryDao());
  }

  followRepository() {
    return new FollowRepository(this.dao.followDao());
  }

  globalRolePermissionRepository() {
    return new GlobalRolePermissionRepository(this.dao.globalRolePermissionDao());
  }

  globalRoleRepository() {
    return new GlobalRoleRepository(this.dao.globalRoleDao());
  }

  globalUserRoleRepository() {
    return new GlobalUserRoleRepository(this.dao.globalUserRoleDao());
  }

  imageUploads() {
    return new ImageUploads(this.media, this.imageJobs);
  }

  mediaStorage() {
    return this.media;
  }

  notificationRepository() {
    return new NotificationRepository(this.dao.notificationDao());
  }

  userSettingsRepository() {
    return new UserSettingsRepository(this.dao.userSettingsDao());
  }

  permissionRepository() {
    return new PermissionRepository(this.dao.permissionDao());
  }

  refreshTokenRepository() {
    return new RefreshTokenRepository(this.dao.refreshTokenDao());
  }

  statisticsRepository() {
    return new StatisticsRepository(this.dao.statisticsDao());
  }

  streamerRolePermissionRepository() {
    return new StreamerRolePermissionRepository(this.dao.streamerRolePermissionDao());
  }

  streamerRoleRepository() {
    return new StreamerRoleRepository(this.dao.streamerRoleDao());
  }

  streamerUserRoleRepository() {
    return new StreamerUserRoleRepository(this.dao.streamerUserRoleDao());
  }

  streamRepository() {
    return new StreamRepository(this.dao.streamDao());
  }

  transaction<T>(work: (repositories: IRepositoryFactory) => Promise<T>): Promise<T> {
    return this.dao.transaction((dao) =>
      work(new RepositoryFactory(dao, this.media, this.imageJobs, this.cache, this.live))
    );
  }

  userRepository() {
    return new UserRepository(this.dao.userDao());
  }

  viewerCountRepository() {
    return new ViewerCountRepository(this.store);
  }
}
