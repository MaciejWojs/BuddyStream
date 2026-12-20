import type { z } from 'zod';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { streamRoom } from '@/modules/chat/api/chat.wire';

import { type streamOutgoingEvents } from './stream.events';

export type StreamRooms = {
  emitToRoom(room: string, event: 'stream.ended', data: z.infer<(typeof streamOutgoingEvents)['stream.ended']>): void;
};

export function broadcastStreams(events: DomainEvents, users: Pick<UserEvents, 'send'>, sockets: StreamRooms) {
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
          owner: {
            avatar_key: owner.avatarKey,
            avatar_placeholder: owner.avatarPlaceholder,
            id: owner.id.value,
            username: owner.username.value
          },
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
