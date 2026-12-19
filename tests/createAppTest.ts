import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { DbDaoFactoryTest } from '@/infrastructure/factories/DbDaoFactoryTest';
import { RepositoryFactory } from '@/infrastructure/factories/RepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { MediaStorageTest } from '@/shared/media/MediaStorageTest';

export function createAppTest() {
  const media = new MediaStorageTest();
  const dao = new DbDaoFactoryTest();
  const repositories = new RepositoryFactory(dao, media);
  const events = new DomainEvents();
  const useCases = new UseCaseFactory(repositories, events);

  return {
    assignGlobalRole: useCases.authorization.assignGlobalRole(),
    assignStreamerRole: useCases.authorization.assignStreamerRole(),
    blockChatUser: useCases.chat.blockChatUser(),
    changeAvatar: useCases.users.changeAvatar(),
    changeEmail: useCases.users.changeEmail(),
    changeThumbnail: useCases.streams.changeStreamThumbnail(),
    changeUsername: useCases.users.changeUsername(),
    channels: repositories.channelRepository(),
    createChannel: useCases.channels.createChannel(),
    createStream: useCases.streams.createStream(),
    editChatMessage: useCases.chat.editChatMessage(),
    events,
    edits: repositories.chatMessageEditRepository(),
    getChatAccess: useCases.chat.getChatAccess(),
    getGlobalUserPermission: useCases.authorization.getGlobalUserPermission(),
    getGlobalUserRoles: useCases.authorization.getGlobalUserRoles(),
    getStreamerUserPermission: useCases.authorization.getStreamerUserPermission(),
    getStreamerUserRoles: useCases.authorization.getStreamerUserRoles(),
    grantGlobalRolePermission: useCases.authorization.grantGlobalRolePermission(),
    grantStreamerRolePermission: useCases.authorization.grantStreamerRolePermission(),
    logoutUser: useCases.auth.logoutUser(),
    listChatBlocks: useCases.chat.listChatBlocks(),
    listChatModeration: useCases.chat.listChatModeration(),
    markStreamLive: useCases.streams.markStreamLive(),
    media,
    messageEvents: dao.chatMessageDao().events,
    messages: repositories.chatMessageRepository(),
    regenerate: useCases.auth.regenerateAccessToken(),
    registerUser: useCases.auth.registerUser(),
    removeChatMessage: useCases.chat.removeChatMessage(),
    restoreChatMessage: useCases.chat.restoreChatMessage(),
    revokeGlobalRole: useCases.authorization.revokeGlobalRole(),
    revokeGlobalRolePermission: useCases.authorization.revokeGlobalRolePermission(),
    revokeStreamerRole: useCases.authorization.revokeStreamerRole(),
    revokeStreamerRolePermission: useCases.authorization.revokeStreamerRolePermission(),
    repositories,
    sendChatMessage: useCases.chat.sendChatMessage(),
    streams: repositories.streamRepository(),
    tokens: repositories.refreshTokenRepository(),
    unblockChatUser: useCases.chat.unblockChatUser(),
    users: repositories.userRepository()
  };
}
