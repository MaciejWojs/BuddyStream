import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type ExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { type IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';

import { type RaiseAlert } from '../application/RaiseAlert';

const FOLLOW_AGAIN_SECONDS = APP_CONFIG.domain.limits.alerts.follow_again_seconds;

/** Says which events raise an alert. Only on the instance where they happened: `alert.raised` reaches the others. */
export function raiseAlerts(
  events: DomainEvents,
  raiseAlert: RaiseAlert,
  channels: Pick<IChannelRepository, 'findById'>,
  store: ExpiringStore
) {
  // Not awaited: without a connection to Valkey it would keep waiting those who follow, moderate or ban.
  const inBackground = (raise: () => Promise<void>) => {
    void raise().catch((error: unknown) => {
      console.error('Alert failed', error);
    });
  };

  events.on('follow.created', ({ followeeId, followerId }) =>
    inBackground(async () => {
      const key = `alerts:follow:${followeeId.value}:${followerId.value}`;
      if (await store.setIfAbsent(key, '1', FOLLOW_AGAIN_SECONDS)) {
        await raiseAlert.execute(followeeId, 'follow', followerId);
      }
    })
  );
  events.on('authorization.moderator.added', ({ streamerId, userId }) =>
    inBackground(() => raiseAlert.execute(streamerId, 'moderator', userId))
  );
  events.on('chat.block.placed', ({ block }) =>
    inBackground(async () => {
      const channel = await channels.findById(block.channelId);
      await raiseAlert.execute(channel!.ownerId, 'ban', block.userId);
    })
  );
}
