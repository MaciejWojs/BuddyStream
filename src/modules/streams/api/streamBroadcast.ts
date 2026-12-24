import type { z } from 'zod';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { wireUserSummary } from '@/modules/users/api/wireUserSummary';

import { type streamOutgoingEvents } from './stream.events';
import { streamRoom } from './streamRoom';

type Outgoing = typeof streamOutgoingEvents;

export type StreamRooms = {
  emitToRoom<K extends keyof Outgoing>(room: string, event: K, data: z.infer<Outgoing[K]>): void;
};

export function broadcastStreams(events: DomainEvents, users: Pick<UserEvents, 'send'>, sockets: StreamRooms) {
  events.onEveryInstance('stream.changed', ({ appearance, streamId }) => {
    sockets.emitToRoom(streamRoom(streamId.value), 'stream.changed', {
      description: appearance.description.value,
      streamId: streamId.value,
      thumbnail_key: appearance.thumbnailKey?.value ?? null,
      thumbnail_placeholder: appearance.thumbnailPlaceholder,
      title: appearance.title.value
    });
  });
  events.onEveryInstance('stream.ended', ({ endedAt, streamId }) => {
    sockets.emitToRoom(streamRoom(streamId.value), 'stream.ended', {
      endedAt: endedAt.toISOString(),
      streamId: streamId.value
    });
  });
  events.onEveryInstance('stream.started', ({ followerIds, owner, startedAt, streamId, title }) => {
    users.send(
      followerIds.map((follower) => follower.value),
      {
        data: {
          owner: wireUserSummary(owner),
          startedAt: startedAt.toISOString(),
          streamId: streamId.value,
          title: title.value
        },
        // A stream starts only once.
        id: streamId.value,
        type: 'stream_started'
      }
    );
  });
}
