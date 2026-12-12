import { RefreshTokenRepository } from '@/modules/auth/infrastructure/repository/RefreshToken.repository';
import { GlobalRoleRepository } from '@/modules/authorization/infrastructure/repository/GlobalRole.repository';
import { GlobalRolePermissionRepository } from '@/modules/authorization/infrastructure/repository/GlobalRolePermission.repository';
import { PermissionRepository } from '@/modules/authorization/infrastructure/repository/Permission.repository';
import { StreamerRoleRepository } from '@/modules/authorization/infrastructure/repository/StreamerRole.repository';
import { StreamerRolePermissionRepository } from '@/modules/authorization/infrastructure/repository/StreamerRolePermission.repository';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { ChatMessageRepository } from '@/modules/chat/infrastructure/repository/ChatMessage.repository';
import { ChatMessageEditRepository } from '@/modules/chat/infrastructure/repository/ChatMessageEdit.repository';
import { FollowRepository } from '@/modules/follows/infrastructure/repository/Follow.repository';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import { UserRepository } from '@/modules/users/infrastructure/repository/User.repository';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';

import { type IDbDaoFactory } from './IDbDaoFactory';
import { type IRepositoryFactory } from './IRepositoryFactory';

export class RepositoryFactory implements IRepositoryFactory {
  constructor(
    private readonly dao: IDbDaoFactory,
    private readonly media: IMediaStorage
  ) {}

  channelRepository() {
    return new ChannelRepository(this.dao.channelDao());
  }

  chatMessageEditRepository() {
    return new ChatMessageEditRepository(this.dao.chatMessageEditDao());
  }

  chatMessageRepository() {
    return new ChatMessageRepository(this.dao.chatMessageDao());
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

  mediaStorage() {
    return this.media;
  }

  permissionRepository() {
    return new PermissionRepository(this.dao.permissionDao());
  }

  refreshTokenRepository() {
    return new RefreshTokenRepository(this.dao.refreshTokenDao());
  }

  streamerRolePermissionRepository() {
    return new StreamerRolePermissionRepository(this.dao.streamerRolePermissionDao());
  }

  streamerRoleRepository() {
    return new StreamerRoleRepository(this.dao.streamerRoleDao());
  }

  streamRepository() {
    return new StreamRepository(this.dao.streamDao());
  }

  userRepository() {
    return new UserRepository(this.dao.userDao());
  }
}
