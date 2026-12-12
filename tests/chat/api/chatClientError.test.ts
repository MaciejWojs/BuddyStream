import { describe, expect, test } from 'bun:test';

import { chatClientError } from '@/modules/chat/api/chatClientError';
import { ChatError } from '@/modules/chat/domain/errors/ChatErrors';

describe('chatClientError', () => {
  test('keeps a missing stream as a client error', () => {
    const error = new ChatError('chat.stream.not_found');
    expect(chatClientError(error)).toEqual({ code: error.code, message: error.message });
  });

  test('surfaces a stream that is not live', () => {
    const error = new ChatError('chat.stream.not_live');
    expect(chatClientError(error)).toEqual({ code: 'chat.stream.not_live', message: error.message });
  });

  test('surfaces a deleted message', () => {
    const error = new ChatError('chat.message.deleted');
    expect(chatClientError(error)).toEqual({ code: 'chat.message.deleted', message: error.message });
  });

  test('surfaces an edit by someone other than the author', () => {
    const error = new ChatError('chat.message.not_author');
    expect(chatClientError(error)).toEqual({ code: 'chat.message.not_author', message: error.message });
  });

  test('hides an unexpected error', () => {
    expect(chatClientError(new Error('database'))).toBeNull();
  });
});
