import type { Socket } from 'socket.io';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { wireUserSummary } from '@/modules/users/api/wireUserSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { BlockChatUser } from '../application/usecases/BlockChatUser';
import { EditChatMessage } from '../application/usecases/EditChatMessage';
import { GetStreamChannel } from '../application/usecases/GetStreamChannel';
import { JoinChat } from '../application/usecases/JoinChat';
import { ListChatModeration } from '../application/usecases/ListChatModeration';
import { ReactToStream } from '../application/usecases/ReactToStream';
import { RemoveChatMessage } from '../application/usecases/RemoveChatMessage';
import { RestoreChatMessage } from '../application/usecases/RestoreChatMessage';
import { SendChatMessage } from '../application/usecases/SendChatMessage';
import { UnblockChatUser } from '../application/usecases/UnblockChatUser';
import { ChatError } from '../domain/errors/ChatErrors';
import { ChatBlockDuration } from '../domain/value-objects/ChatBlockDuration';
import { ChatMessageBody } from '../domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '../domain/value-objects/ChatMessageId';
import { chatIncomingEvents, chatOutgoingEvents } from './chat.events';
import { wireDelete, wireEdit, wireMessage } from './chat.wire';
import { type ChatAction, type ChatAdmission } from './chatAdmission';
import { chatClientError } from './chatClientError';

const JOIN_SUPERSEDED = { code: 'chat.join.superseded', message: 'Join was replaced' } as const;
const NOT_JOINED = { code: 'chat.room.not_joined', message: 'Join the stream before sending' } as const;
const SERVER_CLOSED = { code: 'chat.unavailable', message: 'Chat is unavailable' } as const;
const SESSION_EXPIRED = { code: 'auth.access_token.expired', message: 'Unauthorized' } as const;

export type ChatSocketDeps = {
  admission: ChatAdmission;
  blockChatUser: BlockChatUser;
  editChatMessage: EditChatMessage;
  getStreamChannel: GetStreamChannel;
  joinChat: JoinChat;
  listChatModeration: ListChatModeration;
  reactToStream: ReactToStream;
  removeChatMessage: RemoveChatMessage;
  restoreChatMessage: RestoreChatMessage;
  sendChatMessage: SendChatMessage;
  unblockChatUser: UnblockChatUser;
};

type ChatSocketServer<Incoming extends typeof chatIncomingEvents> = SocketServer<Incoming, typeof chatOutgoingEvents>;
type SocketAck = (payload: Record<string, unknown>) => void;
type ChatPayload = { code: string; message: string };

/** A newer join or a leave came before this join was done. */
class JoinReplaced extends Error {}

function fail<Incoming extends typeof chatIncomingEvents>(
  sockets: ChatSocketServer<Incoming>,
  socket: Socket,
  ack: SocketAck | undefined,
  error: unknown
): void {
  const body = chatClientError(error);
  const payload = body ?? { code: 'internal', message: 'Internal Server Error' };
  if (!body) {
    console.error(error);
  }
  reply(sockets, socket, ack, payload);
}

function refuse<Incoming extends typeof chatIncomingEvents>(
  sockets: ChatSocketServer<Incoming>,
  socket: Socket,
  ack: SocketAck | undefined
): boolean {
  if (sockets.isClosed()) {
    reply(sockets, socket, ack, SERVER_CLOSED);
    return true;
  }
  if (sockets.hasSession(socket)) {
    return false;
  }
  reply(sockets, socket, ack, SESSION_EXPIRED);
  socket.disconnect(true);
  return true;
}

function reply<Incoming extends typeof chatIncomingEvents>(
  sockets: ChatSocketServer<Incoming>,
  socket: Socket,
  ack: SocketAck | undefined,
  payload: ChatPayload
): void {
  sockets.emit(socket, 'chat:error', payload);
  ack?.(payload);
}

/** Answers only the sender. The others hear about the change from `broadcastChat`. */
export function registerChatSocket<Incoming extends typeof chatIncomingEvents>(
  socket: Socket,
  sockets: ChatSocketServer<Incoming>,
  deps: ChatSocketDeps
): void {
  let joinSerial = 0;
  const latestJoin = new Map<string, number>();
  const replaceJoin = (room: string) => {
    const generation = ++joinSerial;
    latestJoin.set(room, generation);
    return generation;
  };
  const isCurrentJoin = (room: string, generation: number) => latestJoin.get(room) === generation;

  const stopIfReplaced = (room: string, generation: number) => {
    if (!isCurrentJoin(room, generation)) {
      throw new JoinReplaced();
    }
  };

  const admit = async (action: ChatAction) => {
    if (!(await deps.admission.allow(action, socket.data.userId))) {
      throw new ChatError('chat.rate_limited');
    }
  };

  const command = async <T>(
    action: ChatAction,
    streamId: string,
    ack: SocketAck | undefined,
    run: () => Promise<T>
  ) => {
    if (refuse(sockets, socket, ack)) {
      return undefined;
    }
    if (!socket.rooms.has(streamRoom(streamId))) {
      reply(sockets, socket, ack, NOT_JOINED);
      return undefined;
    }
    try {
      await admit(action);
      return await run();
    } catch (error) {
      fail(sockets, socket, ack, error);
      return undefined;
    }
  };

  sockets.on(socket, 'chat:join', (data, ack) => {
    return (async () => {
      if (refuse(sockets, socket, ack)) {
        return;
      }
      const room = streamRoom(data.streamId);
      const generation = replaceJoin(room);
      try {
        await admit('join');
        const { blockedUntil, messages, reactions, ...permissions } = await deps.joinChat.execute(
          new StreamId(data.streamId),
          new UserId(socket.data.userId),
          async () => {
            stopIfReplaced(room, generation);
            await socket.join(room);
            stopIfReplaced(room, generation);
          }
        );
        stopIfReplaced(room, generation);
        ack?.({
          ...permissions,
          blockedUntil: blockedUntil?.toISOString() ?? null,
          messages: messages.map(({ author, message }) => wireMessage(message, author)),
          reactions,
          streamId: data.streamId
        });
      } catch (error) {
        if (isCurrentJoin(room, generation)) {
          await socket.leave(room);
        }
        if (!isCurrentJoin(room, generation)) {
          if (!(error instanceof JoinReplaced) && !chatClientError(error)) {
            console.error(error);
          }
          reply(sockets, socket, ack, JOIN_SUPERSEDED);
          return;
        }
        latestJoin.delete(room);
        fail(sockets, socket, ack, error);
      }
    })();
  });

  sockets.on(socket, 'chat:leave', (data, ack) => {
    if (refuse(sockets, socket, ack)) {
      return;
    }
    const room = streamRoom(data.streamId);
    replaceJoin(room);
    void socket.leave(room);
    ack?.({ streamId: data.streamId });
  });

  sockets.on(socket, 'chat:send', async (data, ack) => {
    const message = await command('send', data.streamId, ack, () =>
      deps.sendChatMessage.execute(
        new UserId(socket.data.userId),
        new StreamId(data.streamId),
        new ChatMessageBody(data.body),
        data.id ? new ChatMessageId(data.id) : undefined
      )
    );
    if (!message) {
      return;
    }
    ack?.({ id: message.id.value });
  });

  sockets.on(socket, 'chat:edit', async (data, ack) => {
    const edited = await command('edit', data.streamId, ack, () =>
      deps.editChatMessage.execute(
        new ChatMessageId(data.messageId),
        new ChatMessageBody(data.body),
        new UserId(socket.data.userId),
        new StreamId(data.streamId)
      )
    );
    if (!edited) {
      return;
    }
    ack?.(wireEdit(edited.message));
  });

  sockets.on(socket, 'chat:delete', async (data, ack) => {
    const removed = await command('moderate', data.streamId, ack, () =>
      deps.removeChatMessage.execute(
        new ChatMessageId(data.messageId),
        new UserId(socket.data.userId),
        new StreamId(data.streamId)
      )
    );
    if (!removed) {
      return;
    }
    ack?.(wireDelete(removed.message));
  });

  sockets.on(socket, 'chat:restore', async (data, ack) => {
    const restored = await command('moderate', data.streamId, ack, () =>
      deps.restoreChatMessage.execute(
        new ChatMessageId(data.messageId),
        new UserId(socket.data.userId),
        new StreamId(data.streamId)
      )
    );
    if (!restored) {
      return;
    }
    ack?.(wireMessage(restored.message, restored.author));
  });

  sockets.on(socket, 'chat:block', async (data, ack) => {
    const block = await command('moderate', data.streamId, ack, async () =>
      deps.blockChatUser.execute(
        await deps.getStreamChannel.execute(new StreamId(data.streamId)),
        new UserId(data.userId),
        new ChatBlockDuration(data.seconds),
        new UserId(socket.data.userId)
      )
    );
    if (!block) {
      return;
    }
    ack?.({ expiresAt: block.expiresAt.toISOString(), streamId: data.streamId, userId: data.userId });
  });

  sockets.on(socket, 'chat:unblock', async (data, ack) => {
    const unblocked = await command('moderate', data.streamId, ack, async () =>
      deps.unblockChatUser.execute(
        await deps.getStreamChannel.execute(new StreamId(data.streamId)),
        new UserId(data.userId),
        new UserId(socket.data.userId)
      )
    );
    if (!unblocked) {
      return;
    }
    ack?.({ streamId: data.streamId, userId: data.userId });
  });

  sockets.on(socket, 'chat:react', async (data, ack) => {
    const summary = await command('react', data.streamId, ack, () =>
      deps.reactToStream.execute(new UserId(socket.data.userId), new StreamId(data.streamId), data.reaction)
    );
    if (!summary) {
      return;
    }
    ack?.(summary);
  });

  sockets.on(socket, 'chat:moderation', async (data, ack) => {
    const moderation = await command('moderate', data.streamId, ack, () =>
      deps.listChatModeration.execute(new StreamId(data.streamId), new UserId(socket.data.userId))
    );
    if (!moderation) {
      return;
    }
    ack?.({
      blocks: moderation.blocks.map(({ block, user }) => ({
        blockedBy: block.blockedBy.value,
        expiresAt: block.expiresAt.toISOString(),
        user: wireUserSummary(user),
        userId: block.userId.value
      })),
      messages: moderation.removed.map(({ author, deletedBy, message }) => ({
        ...wireMessage(message, author),
        ...wireDelete(message),
        deletedBy: deletedBy.value
      })),
      streamId: data.streamId
    });
  });
}
