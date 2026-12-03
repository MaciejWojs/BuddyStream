import { describe, expect, it } from 'bun:test';

import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '@/modules/chat/domain/value-objects/ChatMessageEditId';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { ChatMessageDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessage.dao.test';
import { ChatMessageRepository } from '@/modules/chat/infrastructure/repository/ChatMessage.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

function repository() {
  return new ChatMessageRepository(new ChatMessageDaoTest());
}

function message(body = 'Cześć') {
  return new ChatMessage(
    new ChatMessageId(),
    new StreamId(),
    new UserId(),
    new ChatMessageBody(body),
    null,
    new Date('2026-01-01T00:00:00.000Z'),
    null
  );
}

describe('ChatMessageRepository', () => {
  it('returns null when the message and the edit do not exist', async () => {
    const messages = repository();

    expect(await messages.findById(new ChatMessageId())).toBeNull();
    expect(await messages.findEditById(new ChatMessageEditId())).toBeNull();
  });

  it('saves a message and finds the same row', async () => {
    const messages = repository();
    const created = message();

    await messages.save(created);

    const stored = await messages.findById(created.id);
    expect(stored?.id.value).toBe(created.id.value);
    expect(stored?.streamId.value).toBe(created.streamId.value);
    expect(stored?.authorId.value).toBe(created.authorId.value);
    expect(stored?.body.value).toBe('Cześć');
    expect(stored?.deletedAt).toBeNull();
    expect(stored?.createdAt.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });

  it('updates an existing message on the next save', async () => {
    const messages = repository();
    const created = message();
    await messages.save(created);

    await messages.save(created.remove());

    const stored = await messages.findById(created.id);
    expect(stored?.deletedAt).toBeInstanceOf(Date);
    expect(stored?.body.value).toBe('Cześć');
  });

  it('stores the previous body when a message is edited', async () => {
    const messages = repository();
    const created = message('Pierwsza');
    await messages.save(created);
    const edited = created.edit(new ChatMessageBody('Druga'), new UserId(), new ChatMessageEditId());

    await messages.saveEdit(edited.message, edited.edit);

    const stored = await messages.findById(created.id);
    const history = await messages.findEditById(edited.edit.id);
    expect(stored?.body.value).toBe('Druga');
    expect(history?.previousBody.value).toBe('Pierwsza');
    expect(history?.messageId.value).toBe(created.id.value);
    expect(history?.editedBy.value).toBe(edited.edit.editedBy.value);
  });

  it('rejects a second edit with the same id', async () => {
    const messages = repository();
    const created = message();
    await messages.save(created);
    const editId = new ChatMessageEditId();
    const editorId = new UserId();
    const first = created.edit(new ChatMessageBody('Druga'), editorId, editId);
    await messages.saveEdit(first.message, first.edit);

    const second = first.message.edit(new ChatMessageBody('Trzecia'), editorId, editId);
    await expect(messages.saveEdit(second.message, second.edit)).rejects.toThrow('Failed to save chat message edit');
  });
});
