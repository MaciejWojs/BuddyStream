import type { z } from 'zod';

import { alertDomainEvents } from '@/modules/alerts/domain/events/alert.domain-events';
import { authDomainEvents } from '@/modules/auth/domain/events/auth.domain-events';
import { authorizationDomainEvents } from '@/modules/authorization/domain/events/authorization.domain-events';
import { chatDomainEvents } from '@/modules/chat/domain/events/chat.domain-events';
import { followDomainEvents } from '@/modules/follows/domain/events/follow.domain-events';
import { streamDomainEvents } from '@/modules/streams/domain/events/stream.domain-events';

export const domainEvents = {
  ...alertDomainEvents,
  ...authDomainEvents,
  ...authorizationDomainEvents,
  ...chatDomainEvents,
  ...followDomainEvents,
  ...streamDomainEvents
} as const satisfies Record<string, z.ZodType>;

export type DomainEventName = keyof typeof domainEvents;

export type DomainEvent<K extends DomainEventName> = z.infer<(typeof domainEvents)[K]>;

export interface IDomainEvents {
  /** Never rejects: a failing handler cannot undo what has happened. */
  publish<K extends DomainEventName>(name: K, event: DomainEvent<K>): Promise<void>;
}
