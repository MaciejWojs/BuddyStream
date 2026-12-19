import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatBlock } from '../../domain/entities/ChatBlock';
import { ChatMessage } from '../../domain/entities/ChatMessage';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** Everyone gets only what they may undo. */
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
    const [canBlock, canRestore] = await Promise.all([
      this.access.allows(actorId, ownerId, 'chat.block'),
      this.access.allows(actorId, ownerId, 'chat.restore')
    ]);
    if (!canBlock && !canRestore) {
      throw new AuthorizationError('permission.denied');
    }
    const [blocks, removed] = await Promise.all([
      canBlock ? this.chatBlockRepository.findByChannel(stream.channelId) : [],
      canRestore
        ? this.chatMessageRepository.findRemovedByOthers(streamId, APP_CONFIG.domain.limits.chat.history_size)
        : []
    ]);
    return { blocks, removed };
  }
}
