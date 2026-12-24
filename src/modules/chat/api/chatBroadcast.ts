import type { z } from 'zod';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { type DomainEvent, type DomainEventName } from '@/shared/domain/events/domainEvents';

import { type chatOutgoingEvents } from './chat.events';
import { wireDelete, wireEdit, wireMessage } from './chat.wire';

type Outgoing = typeof chatOutgoingEvents;

type ChatBroadcast = keyof Outgoing & DomainEventName;

export type ChatRooms = {
  emitToRoom<K extends ChatBroadcast>(room: string, event: K, data: z.infer<Outgoing[K]>): void;
};

const views: { [K in ChatBroadcast]: (event: DomainEvent<K>) => z.infer<Outgoing[K]> } = {
  'chat.block.lifted': ({ streamId, userId }) => ({ streamId: streamId.value, userId: userId.value }),
  'chat.block.placed': ({ block, streamId }) => ({
    expiresAt: block.expiresAt.toISOString(),
    streamId: streamId.value,
    userId: block.userId.value
  }),
  'chat.message.deleted': ({ message }) => wireDelete(message),
  'chat.message.edited': ({ message }) => wireEdit(message),
  // The clients have dropped the message, so they need all of it, not only its id.
  'chat.message.restored': ({ author, message }) => wireMessage(message, author),
  'chat.message.sent': ({ author, message }) => wireMessage(message, author),
  'chat.reactions.changed': ({ streamId, ...counts }) => ({ ...counts, streamId: streamId.value })
};

export function broadcastChat(events: DomainEvents, sockets: ChatRooms) {
  const forward = <K extends ChatBroadcast>(name: K) => {
    events.onEveryInstance(name, (event) => {
      const data = views[name](event);
      sockets.emitToRoom(streamRoom(data.streamId), name, data);
    });
  };
  for (const name of Object.keys(views) as ChatBroadcast[]) {
    forward(name);
  }
}
