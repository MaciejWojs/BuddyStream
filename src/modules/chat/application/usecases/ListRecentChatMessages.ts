import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';

export class ListRecentChatMessages {
  constructor(private readonly chatMessageRepository: IChatMessageRepository) {}

  execute(streamId: StreamId): Promise<ChatMessage[]> {
    return this.chatMessageRepository.findRecentByStream(streamId, APP_CONFIG.domain.limits.chat.history_size);
  }
}
