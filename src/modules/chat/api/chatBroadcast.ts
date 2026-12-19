import type { z } from 'zod';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type DomainEvent, type DomainEventName } from '@/shared/domain/events/domainEvents';

import { type chatOutgoingEvents } from './chat.events';
import { streamRoom, wireDelete, wireEdit, wireMessage } from './chat.wire';

type Outgoing = typeof chatOutgoingEvents;

type ChatBroadcast = keyof Outgoing & DomainEventName;

export type ChatRooms = {
  emitToRoom<K extends ChatBroadcast>(room: string, event: K, data: z.infer<Outgoing[K]>): void;
};

/** What the clients get to see of each event, or null when there is no chat to tell. */
const views: { [K in ChatBroadcast]: (event: DomainEvent<K>) => z.infer<Outgoing[K]> | null } = {
  'chat.block.lifted': ({ liveStreamId, userId }) =>
    liveStreamId && { streamId: liveStreamId.value, userId: userId.value },
  'chat.block.placed': ({ block, liveStreamId }) =>
    liveStreamId && {
      expiresAt: block.expiresAt.toISOString(),
      streamId: liveStreamId.value,
      userId: block.userId.value
    },
  'chat.message.deleted': ({ message }) => wireDelete(message),
  'chat.message.edited': ({ message }) => wireEdit(message),
  // The clients have dropped the message, so they need all of it, not only its id.
  'chat.message.restored': ({ message }) => wireMessage(message),
  'chat.message.sent': ({ message }) => wireMessage(message)
};

/**
 * Tells the chat of a stream what has changed, whether the change came from a socket or over HTTP. Viewers of one
 * stream are spread over the instances, so each instance tells its own.
 */
export function broadcastChat(events: DomainEvents, sockets: ChatRooms): void {
  const forward = <K extends ChatBroadcast>(name: K) => {
    events.onEveryInstance(name, (event) => {
      const data = views[name](event);
      if (data) {
        sockets.emitToRoom(streamRoom(data.streamId), name, data);
      }
    });
  };
  for (const name of Object.keys(views) as ChatBroadcast[]) {
    forward(name);
  }
}
