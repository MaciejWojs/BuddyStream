import { randomUUIDv7 } from 'bun';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';

import { Alert } from './Alert';

export function broadcastAlerts(events: DomainEvents, pages: Pick<UserEvents, 'send'>, assetsUrl?: string) {
  events.onEveryInstance('alert.raised', ({ imageKey, message, nick, streamerId }) => {
    const imageUrl = assetsUrl && imageKey ? `${assetsUrl}/${imageKey}` : undefined;
    const html = String(<Alert imageUrl={imageUrl} message={message} nick={nick} />);
    pages.send([streamerId.value], { data: { html }, id: randomUUIDv7(), type: 'alert' });
  });
}
