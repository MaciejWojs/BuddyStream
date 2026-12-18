import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** What a user may do in the chat, so that the client can show the right controls. */
export class GetChatAccess {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository
  ) {}

  async execute(streamId: StreamId, userId: UserId): Promise<{ blockedUntil: Date | null; canModerate: boolean }> {
    const { ownerId, stream } = await this.access.moderatedStream(streamId);
    const block = await this.chatBlockRepository.find(stream.channelId, userId);
    return {
      blockedUntil: block?.expiresAt ?? null,
      canModerate: await this.access.allows(userId, ownerId, 'chat.delete')
    };
  }
}
