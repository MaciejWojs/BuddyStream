import { describe, expect, it, spyOn } from 'bun:test';

import { ChatAccessPolicy } from '@/modules/chat/application/ChatAccessPolicy';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';

import { liveMessage } from './fixtures';

const second = new ChatMessageBody('Druga');
const third = new ChatMessageBody('Trzecia');
const error = (code: string) => expect.objectContaining({ code });

/** Lets `action` finish after the next use case has read the message, but before it saves anything. */
function meanwhile(action: () => Promise<unknown>) {
  spyOn(ChatAccessPolicy.prototype, 'liveStream').mockImplementationOnce(async function (
    this: ChatAccessPolicy,
    streamId
  ) {
    await action();
    return this.liveStream(streamId);
  });
}

async function race() {
  const context = await liveMessage();
  const { messageEdits, messageEvents, messages, sent } = context;
  return {
    ...context,
    /** The stored body, whether it is deleted, the previous bodies and the moderation log. */
    state: async () => {
      const stored = await messages.findById(sent.id);
      return {
        body: stored?.body.value,
        deleted: stored?.deletedAt !== null,
        log: messageEvents.map(({ payload }) => payload.type),
        previous: messageEdits.map(({ previous_body }) => previous_body)
      };
    }
  };
}

describe('changes of one message at the same time', () => {
  it('an edit does not bring back a message deleted in the meantime', async () => {
    const { author, editChatMessage, owner, removeChatMessage, sent, state } = await race();
    meanwhile(() => removeChatMessage.execute(sent.id, owner.userId));

    await expect(editChatMessage.execute(sent.id, second, author.userId)).rejects.toEqual(
      error('chat.message.deleted')
    );

    expect(await state()).toEqual({ body: 'Pierwsza', deleted: true, log: ['deleted'], previous: [] });
  });

  it('a deletion keeps an edit made in the meantime', async () => {
    const { author, editChatMessage, owner, removeChatMessage, sent, state } = await race();
    meanwhile(() => editChatMessage.execute(sent.id, second, author.userId));

    const removed = await removeChatMessage.execute(sent.id, owner.userId);

    expect(removed.message.body.value).toBe('Druga');
    expect(await state()).toEqual({ body: 'Druga', deleted: true, log: ['deleted'], previous: ['Pierwsza'] });
  });

  it('two edits both end up in the history', async () => {
    const { author, editChatMessage, sent, state } = await race();
    meanwhile(() => editChatMessage.execute(sent.id, second, author.userId));

    await editChatMessage.execute(sent.id, third, author.userId);

    expect(await state()).toEqual({ body: 'Trzecia', deleted: false, log: [], previous: ['Pierwsza', 'Druga'] });
  });

  it('two deletions are logged and announced once', async () => {
    const { author, events, owner, removeChatMessage, sent, state } = await race();
    const announced: unknown[] = [];
    events.on('chat.message.deleted', ({ message }) => {
      announced.push(message.id.value);
    });
    meanwhile(() => removeChatMessage.execute(sent.id, owner.userId));

    expect((await removeChatMessage.execute(sent.id, author.userId)).changed).toBe(false);

    expect(announced).toEqual([sent.id.value]);
    expect((await state()).log).toEqual(['deleted']);
  });

  it('two restorations are logged once', async () => {
    const { owner, removeChatMessage, restoreChatMessage, sent, state } = await race();
    await removeChatMessage.execute(sent.id, owner.userId);
    meanwhile(() => restoreChatMessage.execute(sent.id, owner.userId));

    expect((await restoreChatMessage.execute(sent.id, owner.userId)).changed).toBe(false);

    expect((await state()).log).toEqual(['deleted', 'restored']);
  });

  it('a restoration does not undo a deletion that the author made in the meantime', async () => {
    const { author, owner, removeChatMessage, restoreChatMessage, sent, state } = await race();
    await removeChatMessage.execute(sent.id, owner.userId);
    meanwhile(async () => {
      await restoreChatMessage.execute(sent.id, owner.userId);
      await removeChatMessage.execute(sent.id, author.userId);
    });

    await expect(restoreChatMessage.execute(sent.id, owner.userId)).rejects.toEqual(
      error('chat.message.deleted_by_author')
    );

    expect(await state()).toMatchObject({ deleted: true, log: ['deleted', 'restored', 'deleted'] });
  });
});
