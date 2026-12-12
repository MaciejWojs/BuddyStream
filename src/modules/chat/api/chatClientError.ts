import { asClientDomainError, type ClientDomainErrorBody } from '@/shared/api/errors/mapDomainError';

import { ChatError } from '../domain/errors/ChatErrors';

const CONFLICT_CODES = new Set<ChatError['code']>([
  'chat.message.deleted',
  'chat.message.not_author',
  'chat.stream.not_live'
]);

export function chatClientError(error: unknown): ClientDomainErrorBody | null {
  if (error instanceof ChatError && CONFLICT_CODES.has(error.code)) {
    return { code: error.code, message: error.message };
  }

  return asClientDomainError(error)?.body ?? null;
}
