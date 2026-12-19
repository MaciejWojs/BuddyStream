import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';

export function broadcastStreams(events: DomainEvents, users: Pick<UserEvents, 'send'>) {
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
