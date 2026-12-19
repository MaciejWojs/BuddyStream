import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { asClientDomainError, type ClientDomainErrorBody } from '@/shared/api/errors/mapDomainError';

import { ChatError } from '../domain/errors/ChatErrors';

const CONFLICT_CODES = new Set<ChatError['code']>([
  'chat.block.protected',
  'chat.message.deleted',
  'chat.message.deleted_by_author',
  'chat.message.not_author',
  'chat.rate_limited',
  'chat.stream.not_live',
  'chat.user.blocked'
]);

export function chatClientError(error: unknown): ClientDomainErrorBody | null {
  if (error instanceof ChatError && CONFLICT_CODES.has(error.code)) {
    return { code: error.code, message: error.message };
  }

  if (error instanceof AuthorizationError && error.code === 'permission.denied') {
    return { code: error.code, message: error.message };
  }

  return asClientDomainError(error)?.body ?? null;
}

/** The same errors over HTTP: a missing permission is 403 and a broken chat rule 409. */
export function chatHttpError(error: unknown): { body: ClientDomainErrorBody; status: 403 | 404 | 409 | 422 } | null {
  if (error instanceof AuthorizationError && error.code === 'permission.denied') {
    return { body: { code: error.code, message: error.message }, status: 403 };
  }
  if (error instanceof ChatError && CONFLICT_CODES.has(error.code)) {
    return { body: { code: error.code, message: error.message }, status: 409 };
  }
  const domainError = asClientDomainError(error);
  return domainError && domainError.status !== 401 ? { body: domainError.body, status: domainError.status } : null;
}
