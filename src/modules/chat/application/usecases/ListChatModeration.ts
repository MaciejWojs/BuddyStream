import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatBlock } from '../../domain/entities/ChatBlock';
import { ChatMessage } from '../../domain/entities/ChatMessage';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** What moderators have done and can still undo: deleted messages and blocks that have not expired. */
export class ListChatModeration {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository,
    private readonly chatMessageRepository: IChatMessageRepository
  ) {}

  async execute(
    streamId: StreamId,
    actorId: UserId
  ): Promise<{ blocks: ChatBlock[]; removed: { deletedBy: UserId; message: ChatMessage }[] }> {
    const { ownerId, stream } = await this.access.moderatedStream(streamId);
    await this.access.authorize(actorId, ownerId, 'chat.delete');
    const [blocks, removed] = await Promise.all([
      this.chatBlockRepository.findByChannel(stream.channelId),
      this.chatMessageRepository.findRemovedByOthers(streamId, APP_CONFIG.domain.limits.chat.history_size)
    ]);
    return { blocks, removed };
  }
}
