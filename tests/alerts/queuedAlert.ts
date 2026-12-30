import { randomUUIDv7 } from 'bun';

import { type QueuedAlert } from '@/modules/alerts/domain/QueuedAlert';

export function queuedAlert(changes: Partial<QueuedAlert> = {}): QueuedAlert {
  return {
    id: randomUUIDv7(),
    imageKey: null,
    kind: 'follow',
    message: '{nick} obserwuje kanał',
    nick: 'bob',
    seconds: 6,
    soundKey: null,
    volume: 100,
    ...changes
  };
}
