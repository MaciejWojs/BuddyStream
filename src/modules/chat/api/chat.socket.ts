import type { Socket } from 'socket.io';
import type { z } from 'zod';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { type IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { BlockChatUser } from '../application/usecases/BlockChatUser';
import { EditChatMessage } from '../application/usecases/EditChatMessage';
import { GetChatAccess } from '../application/usecases/GetChatAccess';
import { ListChatModeration } from '../application/usecases/ListChatModeration';
import { ListRecentChatMessages } from '../application/usecases/ListRecentChatMessages';
import { RemoveChatMessage } from '../application/usecases/RemoveChatMessage';
import { RestoreChatMessage } from '../application/usecases/RestoreChatMessage';
import { SendChatMessage } from '../application/usecases/SendChatMessage';
import { UnblockChatUser } from '../application/usecases/UnblockChatUser';
import { type ChatMessage } from '../domain/entities/ChatMessage';
import { ChatError } from '../domain/errors/ChatErrors';
import { ChatBlockDuration } from '../domain/value-objects/ChatBlockDuration';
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
  blockChatUser: BlockChatUser;
  editChatMessage: EditChatMessage;
  getChatAccess: GetChatAccess;
  listChatModeration: ListChatModeration;
  listRecentChatMessages: ListRecentChatMessages;
  removeChatMessage: RemoveChatMessage;
  restoreChatMessage: RestoreChatMessage;
  sendChatMessage: SendChatMessage;
  streams: IStreamRepository;
  unblockChatUser: UnblockChatUser;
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

  /** Runs a use case if the socket is in the room of the stream and within the rate limit. Errors go to the sender. */
  const command = async <T>(
    streamId: string,
    ack: SocketAck | undefined,
    run: () => Promise<T>
  ): Promise<T | undefined> => {
    if (refuse(sockets, socket, ack)) {
      return undefined;
    }
    if (!socket.rooms.has(streamRoom(streamId))) {
      reply(sockets, socket, ack, NOT_JOINED);
      return undefined;
    }
    if (!(await admit(ack))) {
      return undefined;
    }
    try {
      return await run();
    } catch (error) {
      fail(sockets, socket, ack, error);
      return undefined;
    }
  };

  /** Blocks belong to the channel of the stream. */
  const channelOf = async (streamId: string) => {
    const stream = await deps.streams.findById(new StreamId(streamId));
    if (!stream) {
      throw new ChatError('chat.stream.not_found');
    }
    return stream.channelId;
  };

  /** The change is already stored, so a failed broadcast is only logged. */
  const broadcast = <K extends keyof typeof chatOutgoingEvents>(
    streamId: string,
    event: K,
    data: z.infer<(typeof chatOutgoingEvents)[K]>
  ) => {
    try {
      if (!sockets.emitToOthers(socket, streamRoom(streamId), event, data)) {
        console.error(`${event} broadcast dropped`, streamId);
      }
    } catch (error) {
      console.error(`${event} broadcast dropped`, streamId, error);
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
        const [recent, access] = await Promise.all([
          deps.listRecentChatMessages.execute(streamId),
          deps.getChatAccess.execute(streamId, new UserId(socket.data.userId))
        ]);
        if (!isCurrentJoin(room, generation)) {
          reply(sockets, socket, ack, JOIN_SUPERSEDED);
          return;
        }
        ack?.({
          blockedUntil: access.blockedUntil?.toISOString() ?? null,
          canModerate: access.canModerate,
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

  sockets.on(socket, 'chat:send', async (data, ack) => {
    const message = await command(data.streamId, ack, () =>
      deps.sendChatMessage.execute(
        new UserId(socket.data.userId),
        new StreamId(data.streamId),
        new ChatMessageBody(data.body)
      )
    );
    if (!message) {
      return;
    }
    ack?.({ id: message.id.value });
    broadcast(data.streamId, 'chat:message', wireMessage(message));
  });

  sockets.on(socket, 'chat:edit', async (data, ack) => {
    const edited = await command(data.streamId, ack, () =>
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
    const payload = wireEdit(edited.message);
    ack?.(payload);
    broadcast(data.streamId, 'chat:edit', payload);
  });

  sockets.on(socket, 'chat:delete', async (data, ack) => {
    const removed = await command(data.streamId, ack, () =>
      deps.removeChatMessage.execute(
        new ChatMessageId(data.messageId),
        new UserId(socket.data.userId),
        new StreamId(data.streamId)
      )
    );
    if (!removed) {
      return;
    }
    const payload = wireDelete(removed.message);
    ack?.(payload);
    if (removed.changed) {
      broadcast(data.streamId, 'chat:delete', payload);
    }
  });

  sockets.on(socket, 'chat:restore', async (data, ack) => {
    const restored = await command(data.streamId, ack, () =>
      deps.restoreChatMessage.execute(
        new ChatMessageId(data.messageId),
        new UserId(socket.data.userId),
        new StreamId(data.streamId)
      )
    );
    if (!restored) {
      return;
    }
    // The others have dropped the message, so they need all of it, not only its id.
    const payload = wireMessage(restored.message);
    ack?.(payload);
    if (restored.changed) {
      broadcast(data.streamId, 'chat:restore', payload);
    }
  });

  sockets.on(socket, 'chat:block', async (data, ack) => {
    const block = await command(data.streamId, ack, async () =>
      deps.blockChatUser.execute(
        await channelOf(data.streamId),
        new UserId(data.userId),
        new ChatBlockDuration(data.seconds),
        new UserId(socket.data.userId)
      )
    );
    if (!block) {
      return;
    }
    const payload = {
      expiresAt: block.expiresAt.toISOString(),
      streamId: data.streamId,
      userId: data.userId
    };
    ack?.(payload);
    broadcast(data.streamId, 'chat:block', payload);
  });

  sockets.on(socket, 'chat:unblock', async (data, ack) => {
    const unblocked = await command(data.streamId, ack, async () =>
      deps.unblockChatUser.execute(
        await channelOf(data.streamId),
        new UserId(data.userId),
        new UserId(socket.data.userId)
      )
    );
    if (!unblocked) {
      return;
    }
    const payload = { streamId: data.streamId, userId: data.userId };
    ack?.(payload);
    if (unblocked.changed) {
      broadcast(data.streamId, 'chat:unblock', payload);
    }
  });

  sockets.on(socket, 'chat:moderation', async (data, ack) => {
    const moderation = await command(data.streamId, ack, () =>
      deps.listChatModeration.execute(new StreamId(data.streamId), new UserId(socket.data.userId))
    );
    if (!moderation) {
      return;
    }
    ack?.({
      blocks: moderation.blocks.map((block) => ({
        blockedBy: block.blockedBy.value,
        expiresAt: block.expiresAt.toISOString(),
        userId: block.userId.value
      })),
      messages: moderation.removed.map(({ deletedBy, message }) => ({
        ...wireMessage(message),
        ...wireDelete(message),
        deletedBy: deletedBy.value
      })),
      streamId: data.streamId
    });
  });
}
