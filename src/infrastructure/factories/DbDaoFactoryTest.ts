import { RefreshTokenDaoTest } from '@/modules/auth/infrastructure/dao/RefreshToken.dao.test';
import { GlobalRoleDaoTest } from '@/modules/authorization/infrastructure/dao/GlobalRole.dao.test';
import { GlobalRolePermissionDaoTest } from '@/modules/authorization/infrastructure/dao/GlobalRolePermission.dao.test';
import { GlobalUserRoleDaoTest } from '@/modules/authorization/infrastructure/dao/GlobalUserRole.dao.test';
import { PermissionDaoTest } from '@/modules/authorization/infrastructure/dao/Permission.dao.test';
import { StreamerRoleDaoTest } from '@/modules/authorization/infrastructure/dao/StreamerRole.dao.test';
import { StreamerRolePermissionDaoTest } from '@/modules/authorization/infrastructure/dao/StreamerRolePermission.dao.test';
import { StreamerUserRoleDaoTest } from '@/modules/authorization/infrastructure/dao/StreamerUserRole.dao.test';
import { ChannelDaoTest } from '@/modules/channels/infrastructure/dao/Channel.dao.test';
import { ChatBlockDaoTest } from '@/modules/chat/infrastructure/dao/ChatBlock.dao.test';
import { ChatMessageDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessage.dao.test';
import { ChatMessageEditDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessageEdit.dao.test';
import { FollowDaoTest } from '@/modules/follows/infrastructure/dao/Follow.dao.test';
import { StreamDaoTest } from '@/modules/streams/infrastructure/dao/Stream.dao.test';
import { UserDaoTest } from '@/modules/users/infrastructure/dao/User.dao.test';

import { type IDbDaoFactory } from './IDbDaoFactory';

export class DbDaoFactoryTest implements IDbDaoFactory {
  private channels: ChannelDaoTest | undefined;

  private chatBlocks: ChatBlockDaoTest | undefined;

  private chatMessageEdits: ChatMessageEditDaoTest | undefined;

  private chatMessages: ChatMessageDaoTest | undefined;

  private follows: FollowDaoTest | undefined;

  private globalRolePermissions: GlobalRolePermissionDaoTest | undefined;

  private globalRoles: GlobalRoleDaoTest | undefined;

  private globalUserRoles: GlobalUserRoleDaoTest | undefined;

  private permissions: PermissionDaoTest | undefined;

  private refreshTokens: RefreshTokenDaoTest | undefined;

  private streamerRolePermissions: StreamerRolePermissionDaoTest | undefined;

  private streamerRoles: StreamerRoleDaoTest | undefined;

  private streamerUserRoles: StreamerUserRoleDaoTest | undefined;

  private streams: StreamDaoTest | undefined;

  private users: UserDaoTest | undefined;

  channelDao() {
    this.channels ??= new ChannelDaoTest();
    return this.channels;
  }

  chatBlockDao() {
    this.chatBlocks ??= new ChatBlockDaoTest();
    return this.chatBlocks;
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

  globalRolePermissionDao() {
    this.globalRolePermissions ??= new GlobalRolePermissionDaoTest();
    return this.globalRolePermissions;
  }

  globalUserRoleDao() {
    this.globalUserRoles ??= new GlobalUserRoleDaoTest();
    return this.globalUserRoles;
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

  streamerRolePermissionDao() {
    this.streamerRolePermissions ??= new StreamerRolePermissionDaoTest();
    return this.streamerRolePermissions;
  }

  streamerUserRoleDao() {
    this.streamerUserRoles ??= new StreamerUserRoleDaoTest();
    return this.streamerUserRoles;
  }

  userDao() {
    this.users ??= new UserDaoTest();
    return this.users;
  }
}
