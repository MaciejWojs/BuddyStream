import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { type UserSummary } from '@/modules/users/domain/userSummary';
import { type UserEvent } from '@/shared/events/UserEvent';

import { type FindChatStreamer } from '../application/usecases/FindChatStreamer';
import { type FindLiveChat } from '../application/usecases/FindLiveChat';
import { ChatMessage } from '../domain/entities/ChatMessage';
import { OverlayMessage } from './OverlayMessage';
import { blockElementId, BlockNotice, ModeratorNotice } from './OverlayNotice';

type SentMessage = { author: UserSummary; message: ChatMessage };

/** One that is not new goes to its place by time. The clocks of the instances differ, so a new one is always last. */
export function showMessage({ author, message }: SentMessage, isNew = false): UserEvent {
  const { body, createdAt, id } = message;
  const html = String(
    <OverlayMessage body={body.value} id={id.value} nick={author.username.value} sentAt={createdAt.toISOString()} />
  );
  return { data: { html, isNew, isTest: false }, id: id.value, type: 'chat_message' };
}

/** To the pages in OBS. A message is rendered once, and only while this instance has such a page open. */
export function broadcastChatOverlay(
  events: DomainEvents,
  pages: Pick<UserEvents, 'connections' | 'send'>,
  findChatStreamer: Pick<FindChatStreamer, 'execute'>,
  findLiveChat: Pick<FindLiveChat, 'execute'>
) {
  // It never changes, so one read for each stream is enough.
  const streamers = new Map<string, Promise<string>>();
  const findStreamer = (streamId: StreamId) => {
    const known = streamers.get(streamId.value);
    if (known) {
      return known;
    }
    const found = findChatStreamer.execute(streamId).then(({ value }) => value);
    streamers.set(streamId.value, found);
    found.catch(() => streamers.delete(streamId.value));
    return found;
  };

  const send = async (streamId: StreamId, render: () => UserEvent) => {
    if (pages.connections > 0) {
      pages.send([await findStreamer(streamId)], render());
    }
  };

  events.onEveryInstance('chat.message.sent', (sent) => send(sent.message.streamId, () => showMessage(sent, true)));
  events.onEveryInstance('chat.message.restored', (sent) => send(sent.message.streamId, () => showMessage(sent)));
  events.onEveryInstance('chat.message.edited', ({ message: { body, id, streamId } }) =>
    send(streamId, () => ({
      data: { body: body.value, id: id.value },
      id: crypto.randomUUID(),
      type: 'chat_message_edited'
    }))
  );
  events.onEveryInstance('chat.message.deleted', ({ message: { id, streamId } }) =>
    send(streamId, () => ({ data: { id: id.value }, id: crypto.randomUUID(), type: 'chat_message_removed' }))
  );
  events.onEveryInstance('chat.block.placed', ({ block, streamId, user }) =>
    send(streamId, () => ({
      data: { html: String(<BlockNotice block={block} user={user} />), isNew: true, isTest: false },
      id: crypto.randomUUID(),
      type: 'chat_message'
    }))
  );
  events.onEveryInstance('chat.block.lifted', ({ streamId, userId }) =>
    send(streamId, () => ({ data: { id: blockElementId(userId) }, id: crypto.randomUUID(), type: 'chat_block_lifted' }))
  );
  events.onEveryInstance('authorization.moderator.added', async ({ streamerId, user }) => {
    if (pages.connections === 0) {
      return;
    }
    // Otherwise it would wait on the page for the next stream.
    const isLive = await findLiveChat.execute(streamerId);
    if (isLive) {
      const html = String(<ModeratorNotice user={user} />);
      pages.send([streamerId.value], {
        data: { html, isNew: true, isTest: false },
        id: crypto.randomUUID(),
        type: 'chat_message'
      });
    }
  });
  events.onEveryInstance('stream.ended', async ({ streamId }) => {
    await send(streamId, () => ({ data: {}, id: crypto.randomUUID(), type: 'chat_ended' }));
    streamers.delete(streamId.value);
  });
  events.onEveryInstance('chat.overlay.tested', ({ body, streamer }) => {
    const id = crypto.randomUUID();
    const html = String(
      <OverlayMessage body={body.value} id={id} nick={streamer.username.value} sentAt={new Date().toISOString()} />
    );
    pages.send([streamer.id.value], { data: { html, isNew: true, isTest: true }, id, type: 'chat_message' });
  });
}
