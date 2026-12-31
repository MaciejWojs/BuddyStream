import { type IAlertQueue } from '@/modules/alerts/domain/repositories/IAlertQueue';
import { type IAlertSettingsRepository } from '@/modules/alerts/domain/repositories/IAlertSettings.repository';
import { type IRefreshTokenRepository } from '@/modules/auth/domain/repositories/IRefreshToken.repository';
import { type IGlobalRoleRepository } from '@/modules/authorization/domain/repositories/IGlobalRole.repository';
import { type IGlobalRolePermissionRepository } from '@/modules/authorization/domain/repositories/IGlobalRolePermission.repository';
import { type IGlobalUserRoleRepository } from '@/modules/authorization/domain/repositories/IGlobalUserRole.repository';
import { type IPermissionRepository } from '@/modules/authorization/domain/repositories/IPermission.repository';
import { type IStreamerRoleRepository } from '@/modules/authorization/domain/repositories/IStreamerRole.repository';
import { type IStreamerRolePermissionRepository } from '@/modules/authorization/domain/repositories/IStreamerRolePermission.repository';
import { type IStreamerUserRoleRepository } from '@/modules/authorization/domain/repositories/IStreamerUserRole.repository';
import { type IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { type IChatBlockRepository } from '@/modules/chat/domain/repositories/IChatBlock.repository';
import { type IChatMessageRepository } from '@/modules/chat/domain/repositories/IChatMessage.repository';
import { type IChatReactionRepository } from '@/modules/chat/domain/repositories/IChatReaction.repository';
import { type IDiscoveryRepository } from '@/modules/discovery/domain/repositories/IDiscovery.repository';
import { type IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { type INotificationRepository } from '@/modules/notifications/domain/repositories/INotification.repository';
import { type IUserSettingsRepository } from '@/modules/settings/domain/IUserSettings.repository';
import { type IStatisticsRepository } from '@/modules/statistics/domain/repositories/IStatistics.repository';
import { type IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';
import { type IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { type IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { type ImageUploads } from '@/shared/media/ImageUploads';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { type Broadcasting } from '@/shared/video/Broadcasting';

export interface IRepositoryFactory {
  alertQueue(): IAlertQueue;
  alertSettingsRepository(): IAlertSettingsRepository;
  /** Missing when IVS is not configured. */
  broadcasting(): Broadcasting | undefined;
  channelRepository(): IChannelRepository;
  chatBlockRepository(): IChatBlockRepository;
  chatMessageRepository(): IChatMessageRepository;
  chatReactionRepository(): IChatReactionRepository;
  discoveryRepository(): IDiscoveryRepository;
  followRepository(): IFollowRepository;
  globalRolePermissionRepository(): IGlobalRolePermissionRepository;
  globalRoleRepository(): IGlobalRoleRepository;
  globalUserRoleRepository(): IGlobalUserRoleRepository;
  imageUploads(): ImageUploads;
  mediaStorage(): IMediaStorage;
  notificationRepository(): INotificationRepository;
  userSettingsRepository(): IUserSettingsRepository;
  permissionRepository(): IPermissionRepository;
  refreshTokenRepository(): IRefreshTokenRepository;
  statisticsRepository(): IStatisticsRepository;
  streamerRolePermissionRepository(): IStreamerRolePermissionRepository;
  streamerRoleRepository(): IStreamerRoleRepository;
  streamerUserRoleRepository(): IStreamerUserRoleRepository;
  streamRepository(): IStreamRepository;
  /** Everything `work` does through the given repositories is saved together or not at all. */
  transaction<T>(work: (repositories: IRepositoryFactory) => Promise<T>): Promise<T>;
  userRepository(): IUserRepository;
  viewerCountRepository(): IViewerCountRepository;
}
