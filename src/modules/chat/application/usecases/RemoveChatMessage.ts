import { GetGlobalUserPermission } from '@/modules/authorization/application/use-cases/GetGlobalUserPermission';
import { GetStreamerUserPermission } from '@/modules/authorization/application/use-cases/GetStreamerUserPermission';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';

export class RemoveChatMessage {
  constructor(
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly getGlobalUserPermission: GetGlobalUserPermission,
    private readonly getStreamerUserPermission: GetStreamerUserPermission
  ) {}

  async execute(
    messageId: ChatMessageId,
    actorId: UserId,
    streamId?: StreamId
  ): Promise<{ changed: boolean; message: ChatMessage }> {
    const message = await this.chatMessageRepository.findById(messageId);
    if (!message || (streamId && message.streamId.value !== streamId.value)) {
      throw new ChatError('chat.message.not_found');
    }

    const stream = await this.streamRepository.findById(message.streamId);
    if (!stream) {
      throw new ChatError('chat.stream.not_found');
    }
    if (stream.status.value !== 'live') {
      throw new ChatError('chat.stream.not_live');
    }

    const channel = await this.channelRepository.findById(stream.channelId);
    if (!channel) {
      throw new ChatError('chat.stream.not_found');
    }

    const isAuthor = message.authorId.value === actorId.value;
    const isOwner = channel.ownerId.value === actorId.value;
    if (!isAuthor && !isOwner) {
      const code = new PermissionCode('chat.delete');
      const granted =
        (await this.getGlobalUserPermission.execute(actorId, code)) ??
        (await this.getStreamerUserPermission.execute(actorId, channel.ownerId, code));
      if (!granted) {
        throw new AuthorizationError('permission.denied');
      }
    }

    const changed = message.deletedAt === null;
    const removed = message.remove();
    await this.chatMessageRepository.save(removed);
    return { changed, message: removed };
  }
}
