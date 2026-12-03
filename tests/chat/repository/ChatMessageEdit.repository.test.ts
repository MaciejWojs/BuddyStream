import { describe, expect, it } from 'bun:test';

import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '@/modules/chat/domain/value-objects/ChatMessageEditId';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { ChatMessageDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessage.dao.test';
import { ChatMessageEditDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessageEdit.dao.test';
import { ChatMessageRepository } from '@/modules/chat/infrastructure/repository/ChatMessage.repository';
import { ChatMessageEditRepository } from '@/modules/chat/infrastructure/repository/ChatMessageEdit.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

function repositories() {
  const messageDao = new ChatMessageDaoTest();
  return {
    messages: new ChatMessageRepository(messageDao),
    edits: new ChatMessageEditRepository(new ChatMessageEditDaoTest(messageDao))
  };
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

describe('ChatMessageEditRepository', () => {
  it('returns null when the edit does not exist', async () => {
    const { edits } = repositories();

    expect(await edits.findById(new ChatMessageEditId())).toBeNull();
  });

  it('stores the previous body of an existing message', async () => {
    const { messages, edits } = repositories();
    const created = message('Pierwsza');
    await messages.save(created);
    const edited = created.edit(new ChatMessageBody('Druga'), new UserId(), new ChatMessageEditId());

    await edits.save(edited.edit);

    const history = await edits.findById(edited.edit.id);
    expect(history?.previousBody.value).toBe('Pierwsza');
    expect(history?.messageId.value).toBe(created.id.value);
    expect(history?.editedBy.value).toBe(edited.edit.editedBy.value);
  });

  it('rejects an edit of a missing message', async () => {
    const { edits } = repositories();
    const edited = message().edit(new ChatMessageBody('Druga'), new UserId(), new ChatMessageEditId());

    await expect(edits.save(edited.edit)).rejects.toThrow('Failed to save chat message edit');
  });

  it('rejects a second edit with the same id', async () => {
    const { messages, edits } = repositories();
    const created = message();
    await messages.save(created);
    const editId = new ChatMessageEditId();
    const editorId = new UserId();
    const first = created.edit(new ChatMessageBody('Druga'), editorId, editId);
    await edits.save(first.edit);

    const second = first.message.edit(new ChatMessageBody('Trzecia'), editorId, editId);
    await expect(edits.save(second.edit)).rejects.toThrow('Failed to save chat message edit');
  });
});
