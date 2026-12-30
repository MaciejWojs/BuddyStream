import { DomainError, type DomainErrorSpec } from '@/shared/domain/errors/DomainError';

const alertErrorCatalog = {
  'alert.message.invalid': {
    kind: 'validation',
    message: 'Invalid alert message'
  }
} as const satisfies Record<string, DomainErrorSpec>;

type AlertErrorCode = keyof typeof alertErrorCatalog;

type AlertErrorDefinition<C extends AlertErrorCode> = (typeof alertErrorCatalog)[C];

export class AlertError<C extends AlertErrorCode = AlertErrorCode> extends DomainError<
  C,
  AlertErrorDefinition<C>['kind'],
  AlertErrorDefinition<C>['message']
> {
  constructor(code: C) {
    const definition = alertErrorCatalog[code] as AlertErrorDefinition<C>;
    super(code, definition.kind, definition.message);
  }
}
