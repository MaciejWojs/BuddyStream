import type { Socket } from 'socket.io';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { type IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { EditChatMessage } from '../application/usecases/EditChatMessage';
import { ListRecentChatMessages } from '../application/usecases/ListRecentChatMessages';
import { RemoveChatMessage } from '../application/usecases/RemoveChatMessage';
import { RestoreChatMessage } from '../application/usecases/RestoreChatMessage';
import { SendChatMessage } from '../application/usecases/SendChatMessage';
import { type ChatMessage } from '../domain/entities/ChatMessage';
import { ChatError } from '../domain/errors/ChatErrors';
import { ChatMessageBody } from '../domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '../domain/value-objects/ChatMessageId';
import { chatIncomingEvents, chatOutgoingEvents } from './chat.events';
import { type ChatAdmission } from './chatAdmission';
import { chatClientError } from './chatClientError';

const JOIN_SUPERSEDED = { code: 'chat.join.superseded', message: 'Join was replaced' } as const;
const NOT_JOINED = { code: 'chat.room.not_joined', message: 'Join the stream before sending' } as const;
const RATE_LIMITED = { code: 'chat.rate_limited', message: 'Too many chat messages' } as const;
const SERVER_CLOSED = { code: 'chat.unavailable', message: 'Chat is unavailable' } as const;
const SESSION_EXPIRED = { code: 'auth.access_token.expired', message: 'Unauthorized' } as const;

export type ChatSocketDeps = {
  admission: ChatAdmission;
  editChatMessage: EditChatMessage;
  listRecentChatMessages: ListRecentChatMessages;
  removeChatMessage: RemoveChatMessage;
  restoreChatMessage: RestoreChatMessage;
  sendChatMessage: SendChatMessage;
  streams: IStreamRepository;
};

type ChatSocketServer<Incoming extends typeof chatIncomingEvents> = SocketServer<Incoming, typeof chatOutgoingEvents>;
type SocketAck = (payload: Record<string, unknown>) => void;
type ChatPayload = { code: string; message: string };

export function streamRoom(streamId: string): string {
  return `stream:${streamId}`;
}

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

function wireMessage(message: ChatMessage) {
  return {
    authorId: message.authorId.value,
    body: message.body.value,
    createdAt: message.createdAt.toISOString(),
    id: message.id.value,
    streamId: message.streamId.value
  };
}

function wireEdit(message: ChatMessage) {
  if (!message.updatedAt) {
    throw new Error('Edited chat message is missing updatedAt');
  }
  return {
    body: message.body.value,
    id: message.id.value,
    streamId: message.streamId.value,
    updatedAt: message.updatedAt.toISOString()
  };
}

function wireDelete(message: ChatMessage) {
  if (!message.deletedAt) {
    throw new Error('Deleted chat message is missing deletedAt');
  }
  return {
    deletedAt: message.deletedAt.toISOString(),
    id: message.id.value,
    streamId: message.streamId.value
  };
}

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

  const admit = async (ack: SocketAck | undefined) => {
    try {
      if (await deps.admission.allow(socket.data.userId)) {
        return true;
      }
      reply(sockets, socket, ack, RATE_LIMITED);
      return false;
    } catch (error) {
      fail(sockets, socket, ack, error);
      return false;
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
        const streamId = new StreamId(data.streamId);
        const stream = await deps.streams.findById(streamId);
        if (!stream) {
          throw new ChatError('chat.stream.not_found');
        }
        if (stream.status.value !== 'live') {
          throw new ChatError('chat.stream.not_live');
        }
        if (!isCurrentJoin(room, generation)) {
          reply(sockets, socket, ack, JOIN_SUPERSEDED);
          return;
        }
        await socket.join(room);
        if (!isCurrentJoin(room, generation)) {
          reply(sockets, socket, ack, JOIN_SUPERSEDED);
          return;
        }
        const recent = await deps.listRecentChatMessages.execute(streamId);
        if (!isCurrentJoin(room, generation)) {
          reply(sockets, socket, ack, JOIN_SUPERSEDED);
          return;
        }
        ack?.({
          messages: recent.map(wireMessage),
          streamId: data.streamId
        });
      } catch (error) {
        if (isCurrentJoin(room, generation)) {
          await socket.leave(room);
        }
        if (!isCurrentJoin(room, generation)) {
          if (!chatClientError(error)) {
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

  sockets.on(socket, 'chat:send', (data, ack) => {
    void (async () => {
      if (refuse(sockets, socket, ack)) {
        return;
      }
      if (!socket.rooms.has(streamRoom(data.streamId))) {
        reply(sockets, socket, ack, NOT_JOINED);
        return;
      }
      if (!(await admit(ack))) {
        return;
      }
      let message: ChatMessage;
      try {
        message = await deps.sendChatMessage.execute(
          new UserId(socket.data.userId),
          new StreamId(data.streamId),
          new ChatMessageBody(data.body)
        );
      } catch (error) {
        fail(sockets, socket, ack, error);
        return;
      }
      ack?.({ id: message.id.value });
      try {
        const delivered = sockets.emitToOthers(
          socket,
          streamRoom(message.streamId.value),
          'chat:message',
          wireMessage(message)
        );
        if (!delivered) {
          console.error('chat broadcast dropped', message.id.value);
        }
      } catch (error) {
        console.error('chat broadcast dropped', message.id.value, error);
      }
    })();
  });

  sockets.on(socket, 'chat:edit', (data, ack) => {
    void (async () => {
      if (refuse(sockets, socket, ack)) {
        return;
      }
      if (!socket.rooms.has(streamRoom(data.streamId))) {
        reply(sockets, socket, ack, NOT_JOINED);
        return;
      }
      if (!(await admit(ack))) {
        return;
      }
      let message: ChatMessage;
      try {
        const edited = await deps.editChatMessage.execute(
          new ChatMessageId(data.messageId),
          new ChatMessageBody(data.body),
          new UserId(socket.data.userId),
          new StreamId(data.streamId)
        );
        message = edited.message;
      } catch (error) {
        fail(sockets, socket, ack, error);
        return;
      }
      const payload = wireEdit(message);
      ack?.(payload);
      try {
        const delivered = sockets.emitToOthers(socket, streamRoom(message.streamId.value), 'chat:edit', payload);
        if (!delivered) {
          console.error('chat edit broadcast dropped', message.id.value);
        }
      } catch (error) {
        console.error('chat edit broadcast dropped', message.id.value, error);
      }
    })();
  });

  sockets.on(socket, 'chat:delete', (data, ack) => {
    void (async () => {
      if (refuse(sockets, socket, ack)) {
        return;
      }
      if (!socket.rooms.has(streamRoom(data.streamId))) {
        reply(sockets, socket, ack, NOT_JOINED);
        return;
      }
      if (!(await admit(ack))) {
        return;
      }
      let removed: Awaited<ReturnType<RemoveChatMessage['execute']>>;
      try {
        removed = await deps.removeChatMessage.execute(
          new ChatMessageId(data.messageId),
          new UserId(socket.data.userId),
          new StreamId(data.streamId)
        );
      } catch (error) {
        fail(sockets, socket, ack, error);
        return;
      }
      const payload = wireDelete(removed.message);
      ack?.(payload);
      if (!removed.changed) {
        return;
      }
      try {
        const delivered = sockets.emitToOthers(
          socket,
          streamRoom(removed.message.streamId.value),
          'chat:delete',
          payload
        );
        if (!delivered) {
          console.error('chat delete broadcast dropped', removed.message.id.value);
        }
      } catch (error) {
        console.error('chat delete broadcast dropped', removed.message.id.value, error);
      }
    })();
  });

  sockets.on(socket, 'chat:restore', (data, ack) => {
    void (async () => {
      if (refuse(sockets, socket, ack)) {
        return;
      }
      if (!socket.rooms.has(streamRoom(data.streamId))) {
        reply(sockets, socket, ack, NOT_JOINED);
        return;
      }
      if (!(await admit(ack))) {
        return;
      }
      let restored: Awaited<ReturnType<RestoreChatMessage['execute']>>;
      try {
        restored = await deps.restoreChatMessage.execute(
          new ChatMessageId(data.messageId),
          new UserId(socket.data.userId),
          new StreamId(data.streamId)
        );
      } catch (error) {
        fail(sockets, socket, ack, error);
        return;
      }
      // The others have dropped the message, so they need all of it, not only its id.
      const payload = wireMessage(restored.message);
      ack?.(payload);
      if (!restored.changed) {
        return;
      }
      try {
        const delivered = sockets.emitToOthers(
          socket,
          streamRoom(restored.message.streamId.value),
          'chat:restore',
          payload
        );
        if (!delivered) {
          console.error('chat restore broadcast dropped', restored.message.id.value);
        }
      } catch (error) {
        console.error('chat restore broadcast dropped', restored.message.id.value, error);
      }
    })();
  });
}
