import { DomainError, type DomainErrorSpec } from '@/shared/domain/errors/DomainError';

const chatErrorCatalog = {
  'chat.message.body.invalid': {
    kind: 'validation',
    message: 'Invalid chat message body'
  },
  'chat.message.deleted': {
    kind: 'invariant',
    message: 'Deleted chat message cannot be edited'
  },
  'chat.message.deleted_by_author': {
    kind: 'invariant',
    message: 'A message deleted by its author cannot be restored by someone else'
  },
  'chat.message.not_author': {
    kind: 'invariant',
    message: 'Only the author can edit a chat message'
  },
  'chat.message.not_found': {
    kind: 'not_found',
    message: 'Chat message not found'
  },
  'chat.stream.not_found': {
    kind: 'not_found',
    message: 'Stream not found'
  },
  'chat.stream.not_live': {
    kind: 'invariant',
    message: 'Chat is only available while the stream is live'
  }
} as const satisfies Record<string, DomainErrorSpec>;

type ChatErrorCode = keyof typeof chatErrorCatalog;

type ChatErrorDefinition<C extends ChatErrorCode> = (typeof chatErrorCatalog)[C];

export class ChatError<C extends ChatErrorCode = ChatErrorCode> extends DomainError<
  C,
  ChatErrorDefinition<C>['kind'],
  ChatErrorDefinition<C>['message']
> {
  constructor(code: C) {
    const definition = chatErrorCatalog[code] as ChatErrorDefinition<C>;
    super(code, definition.kind, definition.message);
  }
}
