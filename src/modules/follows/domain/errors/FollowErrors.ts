import { DomainError, type DomainErrorSpec } from '@/shared/domain/errors/DomainError';

const followErrorCatalog = {
  'follow.already_exists': {
    kind: 'conflict',
    message: 'User already follows this account'
  },
  'follow.followee_not_found': {
    kind: 'not_found',
    message: 'Followed user not found'
  },
  'follow.follower_not_found': {
    kind: 'not_found',
    message: 'Follower not found'
  },
  'follow.not_following': {
    kind: 'not_found',
    message: 'User is not following this account'
  },
  'follow.self': {
    kind: 'validation',
    message: 'User cannot follow themselves'
  }
} as const satisfies Record<string, DomainErrorSpec>;

type FollowErrorCode = keyof typeof followErrorCatalog;

type FollowErrorDefinition<C extends FollowErrorCode> = (typeof followErrorCatalog)[C];

export class FollowError<C extends FollowErrorCode = FollowErrorCode> extends DomainError<
  C,
  FollowErrorDefinition<C>['kind'],
  FollowErrorDefinition<C>['message']
> {
  constructor(code: C) {
    const definition = followErrorCatalog[code] as FollowErrorDefinition<C>;
    super(code, definition.kind, definition.message);
  }
}
