import { describe, expect, it } from 'bun:test';

import { ChatMessageDao } from '@/modules/chat/infrastructure/dao/ChatMessage.dao';
import { type ChatMessageSelect } from '@/modules/chat/infrastructure/dao/IChatMessage.dao';

import { saveLive, saveMessage, saveUser } from './fixtures';
import { rolledBack } from './postgres';

function log(messages: ChatMessageDao, id: string, actorId: string, type: 'deleted' | 'restored', at: Date) {
  return messages.change(id, (message: ChatMessageSelect) => ({
    event: { actor_id: actorId, created_at: at, message_id: id, payload: { type } },
    message: { ...message, deleted_at: type === 'deleted' ? at : null }
  }));
}

describe('ChatMessageDao', () => {
  it(
    'saves a message sent again with the same id once',
    rolledBack(async (db) => {
      const messages = new ChatMessageDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      const message = await saveMessage(db, stream.id, owner.id);

      const again = await messages.create({ ...message, body: 'changed' });

      expect(again).toBeNull();
      expect(await messages.findById(message.id)).toEqual(message);
    })
  );

  it(
    'reads the newest messages, without the deleted ones and other streams',
    rolledBack(async (db) => {
      const { owner, stream } = await saveLive(db, 'ada');
      const elsewhere = await saveLive(db, 'bob');
      await saveMessage(db, elsewhere.stream.id, owner.id, { body: 'elsewhere' });
      for (const [body, minute] of Object.entries({ first: 1, last: 4, second: 2, third: 3 })) {
        const at = new Date(Date.UTC(2026, 11, 1, 12, minute));
        await saveMessage(db, stream.id, owner.id, { body, created_at: at, deleted_at: body === 'third' ? at : null });
      }

      const recent = await new ChatMessageDao(db).findRecentByStream(stream.id, 2);

      expect(recent.map(({ body }) => body)).toEqual(['last', 'second']);
    })
  );

  it(
    'lists what others removed, by the last deletion',
    rolledBack(async (db) => {
      const messages = new ChatMessageDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      const [author, moderator] = [await saveUser(db, 'bob'), await saveUser(db, 'eve')];
      const removed = await saveMessage(db, stream.id, author.id);
      const removedByAuthor = await saveMessage(db, stream.id, author.id);
      const restored = await saveMessage(db, stream.id, author.id);
      const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 12, minute));
      await log(messages, removed.id, moderator.id, 'deleted', at(1));
      await log(messages, removed.id, moderator.id, 'restored', at(2));
      await log(messages, removed.id, owner.id, 'deleted', at(3));
      await log(messages, removedByAuthor.id, author.id, 'deleted', at(4));
      await log(messages, restored.id, owner.id, 'deleted', at(5));
      await log(messages, restored.id, owner.id, 'restored', at(6));

      const list = await messages.findRemovedByOthers(stream.id, 10);

      expect(list.map(({ deletedBy, message }) => [message.id, deletedBy])).toEqual([[removed.id, owner.id]]);
    })
  );

  it(
    'tells who deleted the message last',
    rolledBack(async (db) => {
      const messages = new ChatMessageDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      const author = await saveUser(db, 'bob');
      const { id } = await saveMessage(db, stream.id, author.id);
      await log(messages, id, author.id, 'deleted', new Date('2026-12-01'));
      await log(messages, id, owner.id, 'deleted', new Date('2026-12-02'));

      const seen: (string | null)[] = [];
      await messages.change(id, (message, deletedBy) => {
        seen.push(deletedBy);
        return { message };
      });

      expect(seen).toEqual([owner.id]);
    })
  );
});
