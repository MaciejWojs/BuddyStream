import { describe, expect, it } from 'bun:test';

import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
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
  it('returns null when the message does not exist', async () => {
    const messages = repository();

    expect(await messages.findById(new ChatMessageId())).toBeNull();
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
});
