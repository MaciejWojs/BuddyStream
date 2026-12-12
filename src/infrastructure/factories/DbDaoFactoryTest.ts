import { RefreshTokenDaoTest } from '@/modules/auth/infrastructure/dao/RefreshToken.dao.test';
import { GlobalRoleDaoTest } from '@/modules/authorization/infrastructure/dao/GlobalRole.dao.test';
import { PermissionDaoTest } from '@/modules/authorization/infrastructure/dao/Permission.dao.test';
import { StreamerRoleDaoTest } from '@/modules/authorization/infrastructure/dao/StreamerRole.dao.test';
import { ChannelDaoTest } from '@/modules/channels/infrastructure/dao/Channel.dao.test';
import { ChatMessageDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessage.dao.test';
import { ChatMessageEditDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessageEdit.dao.test';
import { FollowDaoTest } from '@/modules/follows/infrastructure/dao/Follow.dao.test';
import { StreamDaoTest } from '@/modules/streams/infrastructure/dao/Stream.dao.test';
import { UserDaoTest } from '@/modules/users/infrastructure/dao/User.dao.test';

import { type IDbDaoFactory } from './IDbDaoFactory';

export class DbDaoFactoryTest implements IDbDaoFactory {
  private channels: ChannelDaoTest | undefined;

  private chatMessageEdits: ChatMessageEditDaoTest | undefined;

  private chatMessages: ChatMessageDaoTest | undefined;

  private follows: FollowDaoTest | undefined;

  private globalRoles: GlobalRoleDaoTest | undefined;

  private permissions: PermissionDaoTest | undefined;

  private refreshTokens: RefreshTokenDaoTest | undefined;

  private streamerRoles: StreamerRoleDaoTest | undefined;

  private streams: StreamDaoTest | undefined;

  private users: UserDaoTest | undefined;

  channelDao() {
    this.channels ??= new ChannelDaoTest();
    return this.channels;
  }

  chatMessageDao() {
    this.chatMessages ??= new ChatMessageDaoTest();
    return this.chatMessages;
  }

  chatMessageEditDao() {
    this.chatMessageEdits ??= new ChatMessageEditDaoTest(this.chatMessageDao());
    return this.chatMessageEdits;
  }

  followDao() {
    this.follows ??= new FollowDaoTest();
    return this.follows;
  }

  globalRoleDao() {
    this.globalRoles ??= new GlobalRoleDaoTest();
    return this.globalRoles;
  }

  permissionDao() {
    this.permissions ??= new PermissionDaoTest();
    return this.permissions;
  }

  refreshTokenDao() {
    this.refreshTokens ??= new RefreshTokenDaoTest();
    return this.refreshTokens;
  }

  streamDao() {
    this.streams ??= new StreamDaoTest();
    return this.streams;
  }

  streamerRoleDao() {
    this.streamerRoles ??= new StreamerRoleDaoTest();
    return this.streamerRoles;
  }

  userDao() {
    this.users ??= new UserDaoTest();
    return this.users;
  }
}
