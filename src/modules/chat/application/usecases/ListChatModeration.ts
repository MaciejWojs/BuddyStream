import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { attachUsers } from '../attachUsers';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** Everyone gets only what they may undo. */
export class ListChatModeration {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository,
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(streamId: StreamId, actorId: UserId) {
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
    const [blocked, written] = await Promise.all([
      attachUsers(this.userRepository, blocks, ({ userId }) => userId),
      attachUsers(this.userRepository, removed, ({ message }) => message.authorId)
    ]);
    return {
      blocks: blocked.map(({ item, user }) => ({ block: item, user })),
      removed: written.map(({ item, user }) => ({ ...item, author: user }))
    };
  }
}
