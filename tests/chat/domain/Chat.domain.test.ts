import { afterEach, beforeEach, describe, expect, it, setSystemTime } from 'bun:test';

import { randomUUIDv7 } from 'bun';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '@/modules/chat/domain/value-objects/ChatMessageEditId';
import { ChatMessageMapper } from '@/modules/chat/infrastructure/mappers/ChatMessage.mapper';
import { ChatMessageEditMapper } from '@/modules/chat/infrastructure/mappers/ChatMessageEdit.mapper';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

const MAX_LENGTH = APP_CONFIG.database.limits.max_message_body_length;
const now = new Date('2026-01-02T00:00:00.000Z');

const row = {
  id: randomUUIDv7(),
  stream_id: randomUUIDv7(),
  user_id: randomUUIDv7(),
  body: 'Pierwsza',
  deleted_at: null,
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  updated_at: null
};

beforeEach(() => {
  setSystemTime(now);
});

afterEach(() => {
  setSystemTime();
});

describe('ChatMessageBody', () => {
  it('trims the text and accepts it up to the limit', () => {
    expect(new ChatMessageBody('  hej  ').value).toBe('hej');
    expect(new ChatMessageBody('a'.repeat(MAX_LENGTH)).value).toHaveLength(MAX_LENGTH);
  });

  it.each(['', ' \n ', 'a'.repeat(MAX_LENGTH + 1), 'a\0b'])('rejects %p', (body) => {
    expect(() => new ChatMessageBody(body)).toThrow(expect.objectContaining({ code: 'chat.message.body.invalid' }));
  });
});

describe('ChatMessage', () => {
  it('replaces the body and records the previous one', () => {
    const original = ChatMessageMapper.toDomain(row);
    const editor = new UserId();
    const editId = new ChatMessageEditId();

    const { message, edit } = original.edit(new ChatMessageBody('Druga'), editor, editId);

    expect(ChatMessageMapper.toPersistence(message)).toEqual({ ...row, body: 'Druga', updated_at: now });
    expect(ChatMessageEditMapper.toPersistence(edit)).toEqual({
      id: editId.value,
      message_id: row.id,
      previous_body: 'Pierwsza',
      edited_by: editor.value,
      created_at: now,
      updated_at: null
    });
    expect(ChatMessageMapper.toPersistence(original)).toEqual(row);
  });

  it('marks the message as deleted and keeps its body', () => {
    const removed = ChatMessageMapper.toDomain(row).remove();

    expect(ChatMessageMapper.toPersistence(removed)).toEqual({ ...row, deleted_at: now, updated_at: now });
  });

  it('keeps the first deletion time and refuses edits after it', () => {
    const removed = ChatMessageMapper.toDomain(row).remove();
    setSystemTime(new Date('2026-01-03T00:00:00.000Z'));

    expect(removed.remove().deletedAt).toEqual(now);
    expect(() => removed.edit(new ChatMessageBody('Druga'), new UserId(), new ChatMessageEditId())).toThrow(
      expect.objectContaining({ code: 'chat.message.deleted' })
    );
  });
});
