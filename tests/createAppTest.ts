import { finishImage } from '@/bootstrap/finishImage';
import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { RepositoryFactory } from '@/infrastructure/factories/RepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { type StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { type ImageJob } from '@/shared/media/imageJobs';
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
  const imageJobs: ImageJob[] = [];
  const send = async (job: ImageJob) => {
    imageJobs.push(job);
  };
  const repositories = new RepositoryFactory(dao, media, { send }, undefined, {
    keys: new StreamKeyCipher('ab'.repeat(32)),
    recordings,
    video
  });
  const events = new DomainEvents();
  const useCases = new UseCaseFactory(repositories, events);

  /** What the worker does, but the files have no content. */
  async function finishImages(status: 'done' | 'failed' = 'done') {
    for (const { context, source, target, widths } of imageJobs.splice(0)) {
      if (status === 'done') {
        await media.upload(async (file) => {
          await Promise.all(widths.map((width) => file(`${target}-${width}.webp`).write('image')));
        });
      }
      await media.delete(source);
      const image = { format: 'webp', placeholder: 'data:image/png;base64,', status: 'done' } as const;
      await finishImage(useCases, events, { context, target, ...(status === 'done' ? image : { status }) });
    }
  }

  /** The video has arrived and the owner has shown the stream to everybody. */
  async function goLive(id: StreamId, startedAt: Date) {
    await useCases.streams.markStreamLive().execute(id, startedAt, new IvsStreamId('st-1a2b3c'));
    return repositories.streamRepository().change(id, (stream) => stream.publish(startedAt));
  }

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
    finishImages,
    getChannelIngest: useCases.channels.getChannelIngest(),
    getChatAccess: useCases.chat.getChatAccess(),
    getGlobalUserPermission: useCases.authorization.getGlobalUserPermission(),
    getGlobalUserRoles: useCases.authorization.getGlobalUserRoles(),
    getStreamChannel: useCases.chat.getStreamChannel(),
    getStreamerUserPermission: useCases.authorization.getStreamerUserPermission(),
    getStreamerUserRoles: useCases.authorization.getStreamerUserRoles(),
    goLive,
    grantGlobalRolePermission: useCases.authorization.grantGlobalRolePermission(),
    grantStreamerRolePermission: useCases.authorization.grantStreamerRolePermission(),
    imageJobs,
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
    notifications: dao.notificationDao(),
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
    publishStream: useCases.streams.publishStream(),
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
