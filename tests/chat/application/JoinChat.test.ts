import { describe, expect, it } from 'bun:test';

import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { liveMessage } from './fixtures';

const viewer = account('cleo', 'cleo@example.com').userId;

describe('JoinChat', () => {
  it('returns the messages sent while the user was entering', async () => {
    const { author, joinChat, sendChatMessage, sent, stream } = await liveMessage();
    let late: typeof sent | undefined;

    const joined = await joinChat.execute(stream.id, viewer, async () => {
      late = await sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('W trakcie'));
    });

    expect(joined.messages.map(({ author: { username }, message }) => [username.value, message.id.value])).toEqual([
      ['bob', sent.id.value],
      ['bob', late!.id.value]
    ]);
    expect(joined).toMatchObject({ blockedUntil: null, canBlock: false, canDelete: false, canRestore: false });
  });

  it('does not let anybody into a stream that is missing', async () => {
    let entered = false;
    const joining = appTest().joinChat.execute(new StreamId(), viewer, async () => {
      entered = true;
    });

    await expect(joining).rejects.toEqual(expect.objectContaining({ code: 'chat.stream.not_found' }));
    expect(entered).toBe(false);
  });
});

describe('GetStreamChannel', () => {
  it('finds the channel of a stream', async () => {
    const { getStreamChannel, stream } = await liveMessage();

    expect((await getStreamChannel.execute(stream.id)).value).toBe(stream.channelId.value);
  });

  it('rejects a missing stream', async () => {
    await expect(appTest().getStreamChannel.execute(new StreamId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found' })
    );
  });
});
