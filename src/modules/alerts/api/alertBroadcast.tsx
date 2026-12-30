import { randomUUIDv7 } from 'bun';

import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';

import { Alert } from './Alert';

export function broadcastAlerts(events: DomainEvents, pages: Pick<UserEvents, 'send'>) {
  events.onEveryInstance('alert.raised', ({ message, nick, streamerId }) => {
    const html = String(<Alert message={message} nick={nick} />);
    pages.send([streamerId.value], { data: { html }, id: randomUUIDv7(), type: 'alert' });
  });
}
