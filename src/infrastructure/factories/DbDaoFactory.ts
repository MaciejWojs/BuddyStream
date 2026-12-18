import { db } from '@/infrastructure/db/client';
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
import { ChatMessageEditDao } from '@/modules/chat/infrastructure/dao/ChatMessageEdit.dao';
import { FollowDao } from '@/modules/follows/infrastructure/dao/Follow.dao';
import { StreamDao } from '@/modules/streams/infrastructure/dao/Stream.dao';
import { UserDao } from '@/modules/users/infrastructure/dao/User.dao';

import { type IDbDaoFactory } from './IDbDaoFactory';

export class DbDaoFactory implements IDbDaoFactory {
  channelDao() {
    return new ChannelDao(db);
  }

  chatBlockDao() {
    return new ChatBlockDao(db);
  }

  chatMessageDao() {
    return new ChatMessageDao(db);
  }

  chatMessageEditDao() {
    return new ChatMessageEditDao(db);
  }

  followDao() {
    return new FollowDao(db);
  }

  globalRoleDao() {
    return new GlobalRoleDao(db);
  }

  globalRolePermissionDao() {
    return new GlobalRolePermissionDao(db);
  }

  globalUserRoleDao() {
    return new GlobalUserRoleDao(db);
  }

  permissionDao() {
    return new PermissionDao(db);
  }

  refreshTokenDao() {
    return new RefreshTokenDao(db);
  }

  streamDao() {
    return new StreamDao(db);
  }

  streamerRoleDao() {
    return new StreamerRoleDao(db);
  }

  streamerRolePermissionDao() {
    return new StreamerRolePermissionDao(db);
  }

  streamerUserRoleDao() {
    return new StreamerUserRoleDao(db);
  }

  userDao() {
    return new UserDao(db);
  }
}
