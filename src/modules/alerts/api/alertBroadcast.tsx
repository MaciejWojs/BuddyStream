import { randomUUIDv7 } from 'bun';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { imageFiles } from '@/shared/media/imageFiles';

import { Alert } from './Alert';
import { wireAlertQueue } from './wireAlertQueue';

/** To the pages in OBS, and the queue to the studio. */
export function broadcastAlerts(
  events: DomainEvents,
  pages: Pick<UserEvents, 'send'>,
  users: Pick<UserEvents, 'send'>,
  assetsUrl?: string
) {
  events.onEveryInstance('alert.raised', ({ alert, streamerId }) => {
    const { id, imageKey, message, nick, soundKey, volume } = alert;
    const urlOf = (key: string | null) => (assetsUrl && key ? `${assetsUrl}/${key}` : undefined);
    const html = String(
      <Alert
        imageUrl={urlOf(imageKey && imageFiles(imageKey, 'alerts').at(-1)!)}
        message={message}
        nick={nick}
        soundUrl={urlOf(soundKey)}
        volume={volume}
      />
    );
    pages.send([streamerId.value], { data: { html }, id, type: 'alert' });
  });
  events.onEveryInstance('alert.skipped', ({ streamerId }) => {
    pages.send([streamerId.value], { data: {}, id: randomUUIDv7(), type: 'alert_skipped' });
  });
  events.onEveryInstance('alert.queue.changed', ({ streamerId, ...queue }) => {
    users.send([streamerId.value], { data: wireAlertQueue(queue), id: randomUUIDv7(), type: 'alert_queue' });
  });
}
