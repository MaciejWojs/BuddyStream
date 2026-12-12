import { type IRefreshTokenRepository } from '@/modules/auth/domain/repositories/IRefreshToken.repository';
import { type IGlobalRoleRepository } from '@/modules/authorization/domain/repositories/IGlobalRole.repository';
import { type IStreamerRoleRepository } from '@/modules/authorization/domain/repositories/IStreamerRole.repository';
import { type IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { type IChatMessageRepository } from '@/modules/chat/domain/repositories/IChatMessage.repository';
import { type IChatMessageEditRepository } from '@/modules/chat/domain/repositories/IChatMessageEdit.repository';
import { type IFollowRepository } from '@/modules/follows/domain/repositories/IFollow.repository';
import { type IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { type IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';

export interface IRepositoryFactory {
  channelRepository(): IChannelRepository;
  chatMessageEditRepository(): IChatMessageEditRepository;
  chatMessageRepository(): IChatMessageRepository;
  followRepository(): IFollowRepository;
  globalRoleRepository(): IGlobalRoleRepository;
  mediaStorage(): IMediaStorage;
  refreshTokenRepository(): IRefreshTokenRepository;
  streamRepository(): IStreamRepository;
  streamerRoleRepository(): IStreamerRoleRepository;
  userRepository(): IUserRepository;
}
