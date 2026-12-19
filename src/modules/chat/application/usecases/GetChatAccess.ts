import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

export type ChatAccess = {
  blockedUntil: Date | null;
  canBlock: boolean;
  canDelete: boolean;
  canRestore: boolean;
};

export class GetChatAccess {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository
  ) {}

  async execute(streamId: StreamId, userId: UserId): Promise<ChatAccess> {
    const { ownerId, stream } = await this.access.moderatedStream(streamId);
    const [block, canBlock, canDelete, canRestore] = await Promise.all([
      this.chatBlockRepository.find(stream.channelId, userId),
      this.access.allows(userId, ownerId, 'chat.block'),
      this.access.allows(userId, ownerId, 'chat.delete'),
      this.access.allows(userId, ownerId, 'chat.restore')
    ]);
    return { blockedUntil: block?.expiresAt ?? null, canBlock, canDelete, canRestore };
  }
}
