import type { z } from 'zod';

import { authDomainEvents } from '@/modules/auth/domain/events/auth.domain-events';
import { chatDomainEvents } from '@/modules/chat/domain/events/chat.domain-events';

/** The events of every module. Their names start with the name of the module, so they cannot collide. */
export const domainEvents = {
  ...authDomainEvents,
  ...chatDomainEvents
} as const satisfies Record<string, z.ZodType>;

export type DomainEventName = keyof typeof domainEvents;

export type DomainEvent<K extends DomainEventName> = z.infer<(typeof domainEvents)[K]>;

/** Use cases publish what they have already stored. Who reacts, and on which instance, is not their concern. */
export interface IDomainEvents {
  /** Settles when all handlers are done and never rejects: what has happened cannot be undone by a handler. */
  publish<K extends DomainEventName>(name: K, event: DomainEvent<K>): Promise<void>;
}
