import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { asClientDomainError, type ClientDomainErrorBody } from '@/shared/api/errors/mapDomainError';

import { ChatError } from '../domain/errors/ChatErrors';

const CONFLICT_CODES = new Set<ChatError['code']>([
  'chat.block.protected',
  'chat.message.deleted',
  'chat.message.deleted_by_author',
  'chat.message.not_author',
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
