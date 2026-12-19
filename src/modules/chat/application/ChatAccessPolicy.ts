import { GetGlobalUserPermission } from '@/modules/authorization/application/use-cases/GetGlobalUserPermission';
import { GetStreamerUserPermission } from '@/modules/authorization/application/use-cases/GetStreamerUserPermission';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatError } from '../domain/errors/ChatErrors';

/** Whether the chat of a stream is open and who may moderate it. The use cases that need it get it injected. */
export class ChatAccessPolicy {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly getGlobalUserPermission: GetGlobalUserPermission,
    private readonly getStreamerUserPermission: GetStreamerUserPermission
  ) {}

  /** The channel owner moderates without a role. Everyone else needs the permission, globally or on this channel. */
  async allows(actorId: UserId, ownerId: UserId, permission: string): Promise<boolean> {
    if (ownerId.value === actorId.value) {
      return true;
    }
    const code = new PermissionCode(permission);
    const granted =
      (await this.getGlobalUserPermission.execute(actorId, code)) ??
      (await this.getStreamerUserPermission.execute(actorId, ownerId, code));
    return granted !== null;
  }

  async authorize(actorId: UserId, ownerId: UserId, permission: string): Promise<void> {
    if (!(await this.allows(actorId, ownerId, permission))) {
      throw new AuthorizationError('permission.denied');
    }
  }

  /** Blocks belong to the channel, so they are managed whether or not it is live. */
  async channelOwner(channelId: ChannelId): Promise<UserId> {
    const channel = await this.channelRepository.findById(channelId);
    if (!channel) {
      throw new ChatError('chat.channel.not_found');
    }
    return channel.ownerId;
  }

  /** The stream that is live on the channel now, if any. */
  async liveStreamId(channelId: ChannelId): Promise<StreamId | null> {
    const stream = await this.streamRepository.findActiveByChannelId(channelId);
    return stream?.status.value === 'live' ? stream.id : null;
  }

  async liveStream(streamId: StreamId): Promise<Stream> {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new ChatError('chat.stream.not_found');
    }
    if (stream.status.value !== 'live') {
      throw new ChatError('chat.stream.not_live');
    }
    return stream;
  }

  /** The live stream and the owner of its channel, for the checks that depend on who moderates it. */
  async moderatedStream(streamId: StreamId): Promise<{ ownerId: UserId; stream: Stream }> {
    const stream = await this.liveStream(streamId);
    const channel = await this.channelRepository.findById(stream.channelId);
    if (!channel) {
      throw new ChatError('chat.stream.not_found');
    }
    return { ownerId: channel.ownerId, stream };
  }
}
