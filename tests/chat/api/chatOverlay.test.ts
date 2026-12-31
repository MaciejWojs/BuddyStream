import { expect, it, spyOn } from 'bun:test';

import { chatOverlayEvents } from '@/infrastructure/sse/UserEvents';
import { broadcastChatOverlay } from '@/modules/chat/api/chatOverlayBroadcast';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { liveMessage } from '../application/fixtures';

async function openOverlay(username = 'ada') {
  const { events, useCases } = appTest();
  const findChatStreamer = useCases.chat.findChatStreamer();
  const reads = spyOn(findChatStreamer, 'execute');
  broadcastChatOverlay(events, chatOverlayEvents, findChatStreamer);
  const { accessToken, client, cookie } = openStreaming();
  const response = await client.api.v1.chat[':username'].events.$get({ param: { username } });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  const read = async () => {
    const { value } = await reader.read();
    const [event, data] = value!.split('\n');
    return data ? [event!.replace('event: ', ''), JSON.parse(data.replace('data: ', ''))] : [event];
  };
  return { accessToken, client, cookie, read, reader, reads };
}

it('is a page that only the studio can embed', async () => {
  await appTest().users.save(account('ada', 'ada@example.com'));
  const chat = openStreaming().client.api.v1.chat[':username'];
  const page = await chat.$get({ param: { username: 'ada' } });

  expect(statusCode(page)).toBe(200);
  expect(page.headers.get('content-security-policy')).toContain('frame-ancestors http://localhost:3001');
  expect(statusCode(await chat.$get({ param: { username: 'nobody' } }))).toBe(404);
  expect(statusCode(await chat.events.$get({ param: { username: 'nobody' } }))).toBe(404);
});

it('starts with the recent messages and follows the chat until the stream ends', async () => {
  const {
    author,
    editChatMessage,
    events,
    owner,
    removeChatMessage,
    restoreChatMessage,
    sendChatMessage,
    sent,
    stream
  } = await liveMessage();
  const { read, reads } = await openOverlay();
  const first = {
    html: `<li class="message" id="${sent.id.value}" data-sent-at="${sent.createdAt.toISOString()}"><strong>bob</strong><span>Pierwsza</span></li>`,
    isNew: false,
    isTest: false
  };
  expect(await read()).toEqual(['chat_message', first]);
  expect(await read()).toEqual([': ping']);

  await sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('<script>alert(1)</script>'));
  const [type, { html, isNew }] = await read();
  expect([type, isNew]).toEqual(['chat_message', true]);
  expect(html).toContain('<span>&lt;script&gt;alert(1)&lt;/script&gt;</span>');

  await editChatMessage.execute(sent.id, new ChatMessageBody('Poprawiona'), author.userId);
  expect(await read()).toEqual(['chat_message_edited', { body: 'Poprawiona', id: sent.id.value }]);
  await removeChatMessage.execute(sent.id, owner.userId);
  expect(await read()).toEqual(['chat_message_removed', { id: sent.id.value }]);
  await restoreChatMessage.execute(sent.id, owner.userId);
  expect(await read()).toEqual(['chat_message', { ...first, html: first.html.replace('Pierwsza', 'Poprawiona') }]);

  await events.publish('stream.ended', { endedAt: new Date(), streamId: stream.id });
  expect(await read()).toEqual(['chat_ended', {}]);
  expect(reads).toHaveBeenCalledTimes(1);
});

it('gets nothing from the chat of somebody else', async () => {
  const { author, sendChatMessage, stream } = await liveMessage();
  const { read, reader } = await openOverlay('bob');
  expect(await read()).toEqual([': ping']);

  await sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('Druga'));
  chatOverlayEvents.close();
  expect((await reader.read()).done).toBe(true);
});

it('reads nothing while no page is open', async () => {
  const { events, useCases } = appTest();
  const findChatStreamer = useCases.chat.findChatStreamer();
  const reads = spyOn(findChatStreamer, 'execute');
  broadcastChatOverlay(events, { connections: 0, send() {} }, findChatStreamer);

  await events.publish('stream.ended', { endedAt: new Date(), streamId: new StreamId() });
  expect(reads).not.toHaveBeenCalled();
});

it('shows a test message also before the streamer is live', async () => {
  const ada = account('ada', 'ada@example.com');
  await appTest().users.save(ada);
  const { accessToken, client, cookie, read } = await openOverlay();
  expect(await read()).toEqual([': ping']);
  const test = async (id: string, body: string) =>
    statusCode(
      await client.api.v1.users.me['chat-overlay'].test.$post({ ...cookie(await accessToken(id)), json: { body } })
    );

  expect(await test(ada.userId.value, 'Próba')).toBe(204);
  const [type, { html, isTest }] = await read();
  expect([type, isTest]).toEqual(['chat_message', true]);
  expect(html).toContain('<strong>ada</strong><span>Próba</span>');
  expect(await test(ada.userId.value, '  ')).toBe(422);
  expect(await test(userId(), 'Próba')).toBe(404);
});
