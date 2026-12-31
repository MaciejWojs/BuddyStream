import { randomUUIDv7 } from 'bun';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { sendToPages } from '@/shared/api/overlay/sendToPages';
import { type Language } from '@/shared/language';
import { imageFiles } from '@/shared/media/imageFiles';

import { translateMessage } from '../domain/defaultMessages';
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
    const { id, imageKey, kind, message, nick, soundKey, volume } = alert;
    const urlOf = (key: string | null) => (assetsUrl && key ? `${assetsUrl}/${key}` : undefined);
    const render = (language: Language) => (
      <Alert
        imageUrl={urlOf(imageKey && imageFiles(imageKey, 'alerts').at(-1)!)}
        message={translateMessage(kind, message, language)}
        nick={nick}
        soundUrl={urlOf(soundKey)}
        volume={volume}
      />
    );
    sendToPages(pages, streamerId.value, (language) => ({
      data: { html: String(render(language)) },
      id,
      type: 'alert'
    }));
  });
  events.onEveryInstance('alert.skipped', ({ streamerId }) => {
    sendToPages(pages, streamerId.value, () => ({ data: {}, id: randomUUIDv7(), type: 'alert_skipped' }));
  });
  events.onEveryInstance('alert.queue.changed', ({ streamerId, ...queue }) => {
    users.send([streamerId.value], { data: wireAlertQueue(queue), id: randomUUIDv7(), type: 'alert_queue' });
  });
}
