import { randomUUIDv7 } from 'bun';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { imageFiles } from '@/shared/media/imageFiles';

import { Alert } from './Alert';

export function broadcastAlerts(events: DomainEvents, pages: Pick<UserEvents, 'send'>, assetsUrl?: string) {
  events.onEveryInstance('alert.raised', ({ imageKey, message, nick, soundKey, streamerId, volume }) => {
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
    pages.send([streamerId.value], { data: { html }, id: randomUUIDv7(), type: 'alert' });
  });
}
