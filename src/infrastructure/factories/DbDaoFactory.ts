import { db } from '@/infrastructure/db/client';
import { RefreshTokenDao } from '@/modules/auth/infrastructure/dao/RefreshToken.dao';
import { GlobalRoleDao } from '@/modules/authorization/infrastructure/dao/GlobalRole.dao';
import { PermissionDao } from '@/modules/authorization/infrastructure/dao/Permission.dao';
import { StreamerRoleDao } from '@/modules/authorization/infrastructure/dao/StreamerRole.dao';
import { ChannelDao } from '@/modules/channels/infrastructure/dao/Channel.dao';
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

  userDao() {
    return new UserDao(db);
  }
}
