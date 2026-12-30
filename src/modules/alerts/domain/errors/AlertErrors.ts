import { DomainError, type DomainErrorSpec } from '@/shared/domain/errors/DomainError';

const alertErrorCatalog = {
  'alert.image.invalid': {
    kind: 'validation',
    message: 'Invalid alert image'
  },
  'alert.image.too_large': {
    kind: 'validation',
    message: 'Alert image is too large'
  },
  'alert.message.invalid': {
    kind: 'validation',
    message: 'Invalid alert message'
  },
  'alert.sound.invalid': {
    kind: 'validation',
    message: 'Invalid alert sound'
  },
  'alert.sound.too_large': {
    kind: 'validation',
    message: 'Alert sound is too large'
  },
  'alert.sound.too_long': {
    kind: 'validation',
    message: 'Alert sound is too long'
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
