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
import { type IChatMessageEditRepository } from '@/modules/chat/domain/repositories/IChatMessageEdit.repository';
import { type IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { type IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { type IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';

export interface IRepositoryFactory {
  channelRepository(): IChannelRepository;
  chatBlockRepository(): IChatBlockRepository;
  chatMessageEditRepository(): IChatMessageEditRepository;
  chatMessageRepository(): IChatMessageRepository;
  followRepository(): IFollowRepository;
  globalRolePermissionRepository(): IGlobalRolePermissionRepository;
  globalRoleRepository(): IGlobalRoleRepository;
  globalUserRoleRepository(): IGlobalUserRoleRepository;
  mediaStorage(): IMediaStorage;
  permissionRepository(): IPermissionRepository;
  refreshTokenRepository(): IRefreshTokenRepository;
  streamerRolePermissionRepository(): IStreamerRolePermissionRepository;
  streamerRoleRepository(): IStreamerRoleRepository;
  streamerUserRoleRepository(): IStreamerUserRoleRepository;
  streamRepository(): IStreamRepository;
  userRepository(): IUserRepository;
}
