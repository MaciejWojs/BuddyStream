import { type ChatMessage } from '../domain/entities/ChatMessage';

export function streamRoom(streamId: string): string {
  return `stream:${streamId}`;
}

export function wireMessage(message: ChatMessage) {
  return {
    authorId: message.authorId.value,
    body: message.body.value,
    createdAt: message.createdAt.toISOString(),
    id: message.id.value,
    streamId: message.streamId.value
  };
}

export function wireEdit(message: ChatMessage) {
  if (!message.updatedAt) {
    throw new Error('Edited chat message is missing updatedAt');
  }
  return {
    body: message.body.value,
    id: message.id.value,
    streamId: message.streamId.value,
    updatedAt: message.updatedAt.toISOString()
  };
}

export function wireDelete(message: ChatMessage) {
  if (!message.deletedAt) {
    throw new Error('Deleted chat message is missing deletedAt');
  }
  return {
    deletedAt: message.deletedAt.toISOString(),
    id: message.id.value,
    streamId: message.streamId.value
  };
}
