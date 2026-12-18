import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { ChatMessage } from '../domain/entities/ChatMessage';
import { ChatError } from '../domain/errors/ChatErrors';
import { IChatMessageRepository } from '../domain/repositories/IChatMessage.repository';
import { ChatMessageId } from '../domain/value-objects/ChatMessageId';

/** A message of another stream is reported as missing, so that its id reveals nothing. */
export async function findChatMessage(
  chatMessageRepository: IChatMessageRepository,
  messageId: ChatMessageId,
  streamId?: StreamId
): Promise<ChatMessage> {
  const message = await chatMessageRepository.findById(messageId);
  if (!message || (streamId && message.streamId.value !== streamId.value)) {
    throw new ChatError('chat.message.not_found');
  }
  return message;
}
