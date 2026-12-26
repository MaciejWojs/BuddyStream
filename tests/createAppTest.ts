import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { RepositoryFactory } from '@/infrastructure/factories/RepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { StreamKeyCipher } from '@/shared/video/StreamKeyCipher';

import { DbDaoFactoryTest } from './infrastructure/factories/DbDaoFactoryTest';
import { MediaStorageTest } from './shared/media/MediaStorageTest';
import { LiveVideoTest } from './shared/video/LiveVideoTest';
import { RecordingsTest } from './shared/video/RecordingsTest';

export function createAppTest() {
  const media = new MediaStorageTest();
  const recordings = new RecordingsTest();
  const video = new LiveVideoTest();
  const dao = new DbDaoFactoryTest();
  const repositories = new RepositoryFactory(dao, media, undefined, {
    keys: new StreamKeyCipher('ab'.repeat(32)),
    recordings,
    video
  });
  const events = new DomainEvents();
  const useCases = new UseCaseFactory(repositories, events);

  return {
    assignGlobalRole: useCases.authorization.assignGlobalRole(),
    assignStreamerRole: useCases.authorization.assignStreamerRole(),
    blockChatUser: useCases.chat.blockChatUser(),
    cancelStream: useCases.streams.cancelStream(),
    changeAvatar: useCases.users.changeAvatar(),
    changeEmail: useCases.users.changeEmail(),
    changeStreamDetails: useCases.streams.changeStreamDetails(),
    changeThumbnail: useCases.streams.changeStreamThumbnail(),
    changeUsername: useCases.users.changeUsername(),
    channels: repositories.channelRepository(),
    createChannel: useCases.channels.createChannel(),
    createStream: useCases.streams.createStream(),
    editChatMessage: useCases.chat.editChatMessage(),
    events,
    getChannelIngest: useCases.channels.getChannelIngest(),
    getChatAccess: useCases.chat.getChatAccess(),
    getGlobalUserPermission: useCases.authorization.getGlobalUserPermission(),
    getGlobalUserRoles: useCases.authorization.getGlobalUserRoles(),
    getStreamChannel: useCases.chat.getStreamChannel(),
    getStreamerUserPermission: useCases.authorization.getStreamerUserPermission(),
    getStreamerUserRoles: useCases.authorization.getStreamerUserRoles(),
    grantGlobalRolePermission: useCases.authorization.grantGlobalRolePermission(),
    grantStreamerRolePermission: useCases.authorization.grantStreamerRolePermission(),
    joinChat: useCases.chat.joinChat(),
    loginUser: useCases.auth.loginUser(),
    logoutUser: useCases.auth.logoutUser(),
    listChatBlocks: useCases.chat.listChatBlocks(),
    listChatModeration: useCases.chat.listChatModeration(),
    markStreamLive: useCases.streams.markStreamLive(),
    media,
    messageEdits: dao.chatMessageDao().edits,
    messageEvents: dao.chatMessageDao().events,
    messages: repositories.chatMessageRepository(),
    regenerate: useCases.auth.regenerateAccessToken(),
    registerUser: useCases.auth.registerUser(),
    reactToStream: useCases.chat.reactToStream(),
    removeChatMessage: useCases.chat.removeChatMessage(),
    restoreChatMessage: useCases.chat.restoreChatMessage(),
    revokeGlobalRole: useCases.authorization.revokeGlobalRole(),
    revokeGlobalRolePermission: useCases.authorization.revokeGlobalRolePermission(),
    revokeStreamerRole: useCases.authorization.revokeStreamerRole(),
    revokeStreamerRolePermission: useCases.authorization.revokeStreamerRolePermission(),
    replaceStreamKey: useCases.channels.replaceStreamKey(),
    recordings,
    repositories,
    sendChatMessage: useCases.chat.sendChatMessage(),
    streams: repositories.streamRepository(),
    syncLiveStreams: useCases.streams.syncLiveStreams()!,
    tokens: repositories.refreshTokenRepository(),
    unblockChatUser: useCases.chat.unblockChatUser(),
    useCases,
    users: repositories.userRepository(),
    video
  };
}
