import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';

import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { attachUsers } from '../attachUsers';

export class ListRecentChatMessages {
  constructor(
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(streamId: StreamId) {
    const messages = await this.chatMessageRepository.findRecentByStream(
      streamId,
      APP_CONFIG.domain.limits.chat.history_size
    );
    const written = await attachUsers(this.userRepository, messages, ({ authorId }) => authorId);
    return written.map(({ item, user }) => ({ author: user, message: item }));
  }
}
