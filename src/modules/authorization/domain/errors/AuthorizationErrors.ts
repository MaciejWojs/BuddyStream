import { DomainError, type DomainErrorSpec } from '@/shared/domain/errors/DomainError';

const authorizationErrorCatalog = {
  'permission.code.invalid': {
    kind: 'validation',
    message: 'Invalid permission code'
  },
  'permission.denied': {
    kind: 'invariant',
    message: 'Permission denied'
  },
  'permission.description.invalid': {
    kind: 'validation',
    message: 'Invalid permission description'
  },
  'permission.not_found': {
    kind: 'not_found',
    message: 'Permission not found'
  },
  'role.assignment.already_exists': {
    kind: 'conflict',
    message: 'Role already assigned'
  },
  'role.assignment.not_found': {
    kind: 'not_found',
    message: 'Role assignment not found'
  },
  'role.assignment.streamer_not_found': {
    kind: 'not_found',
    message: 'Streamer not found'
  },
  'role.assignment.user_not_found': {
    kind: 'not_found',
    message: 'User not found'
  },
  'role.code.invalid': {
    kind: 'validation',
    message: 'Invalid role code'
  },
  'role.description.invalid': {
    kind: 'validation',
    message: 'Invalid role description'
  },
  'role.global.already_exists': {
    kind: 'conflict',
    message: 'Global role already exists'
  },
  'role.global.not_found': {
    kind: 'not_found',
    message: 'Global role not found'
  },
  'role.name.invalid': {
    kind: 'validation',
    message: 'Invalid role name'
  },
  'role.permission.already_granted': {
    kind: 'conflict',
    message: 'Permission already granted to role'
  },
  'role.permission.not_granted': {
    kind: 'not_found',
    message: 'Permission is not granted to role'
  },
  'role.streamer.already_exists': {
    kind: 'conflict',
    message: 'Streamer role already exists'
  },
  'role.streamer.not_found': {
    kind: 'not_found',
    message: 'Streamer role not found'
  },
  'role.streamer.self': {
    kind: 'invariant',
    message: 'Streamer cannot receive their own role'
  }
} as const satisfies Record<string, DomainErrorSpec>;

type AuthorizationErrorCode = keyof typeof authorizationErrorCatalog;

type AuthorizationErrorDefinition<C extends AuthorizationErrorCode> = (typeof authorizationErrorCatalog)[C];

export class AuthorizationError<C extends AuthorizationErrorCode = AuthorizationErrorCode> extends DomainError<
  C,
  AuthorizationErrorDefinition<C>['kind'],
  AuthorizationErrorDefinition<C>['message']
> {
  constructor(code: C) {
    const definition = authorizationErrorCatalog[code] as AuthorizationErrorDefinition<C>;
    super(code, definition.kind, definition.message);
  }
}
