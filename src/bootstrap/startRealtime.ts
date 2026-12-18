import type { WebSocketData } from '@socket.io/bun-engine';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { InstanceDirectory } from '@/infrastructure/instances/InstanceDirectory';
import { createKeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { bindSessionEnd, bindSocketServer } from '@/infrastructure/ws/currentSocketServer';
import { RoomBroadcast } from '@/infrastructure/ws/RoomBroadcast';
import { showSocketEvents } from '@/infrastructure/ws/showSocketEvents';
import { SocketServer } from '@/infrastructure/ws/SocketServer';
import { authAckEvents, authIncomingEvents } from '@/modules/auth/api/auth.events';
import { registerAuthSocket } from '@/modules/auth/api/auth.socket';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { chatAckEvents, chatIncomingEvents, chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { type ChatSocketDeps, registerChatSocket } from '@/modules/chat/api/chat.socket';
import { chatAdmission, memoryRateCounter } from '@/modules/chat/api/chatAdmission';

function publishedId(data: unknown): unknown {
  if (typeof data !== 'object' || data === null || !('id' in data)) {
    return undefined;
  }
  return data.id;
}

const socketEvents = {
  ack: { ...authAckEvents, ...chatAckEvents },
  incoming: { ...authIncomingEvents, ...chatIncomingEvents },
  outgoing: { ...chatOutgoingEvents }
};

export async function startRealtime(repositories: IRepositoryFactory) {
  showSocketEvents(socketEvents);
  const env = EnvProvider.getInstance();
  const useCases = new UseCaseFactory(repositories);
  const streams = repositories.streamRepository();
  const refreshTokens = repositories.refreshTokenRepository();
  const socketServer = new SocketServer(
    {
      incoming: socketEvents.incoming,
      outgoing: socketEvents.outgoing
    },
    async (sessionId) => {
      const token = await refreshTokens.findById(new RefreshTokenId(sessionId));
      return token?.isActive() ?? false;
    }
  );
  bindSocketServer(socketServer);
  const valkeyUrl = env.get('VALKEY_URL');
  const store = valkeyUrl ? createKeyValueStore(valkeyUrl) : undefined;
  const chatDeps: ChatSocketDeps = {
    admission: chatAdmission(store ?? memoryRateCounter()),
    blockChatUser: useCases.chat.blockChatUser(),
    editChatMessage: useCases.chat.editChatMessage(),
    getChatAccess: useCases.chat.getChatAccess(),
    listChatModeration: useCases.chat.listChatModeration(),
    listRecentChatMessages: useCases.chat.listRecentChatMessages(),
    removeChatMessage: useCases.chat.removeChatMessage(),
    restoreChatMessage: useCases.chat.restoreChatMessage(),
    sendChatMessage: useCases.chat.sendChatMessage(),
    streams,
    unblockChatUser: useCases.chat.unblockChatUser()
  };
  socketServer.start((socket) => {
    registerAuthSocket(socket, socketServer);
    registerChatSocket(socket, socketServer, chatDeps);
  }, env.get('CLIENT_ORIGIN'));
  const sockets = socketServer.engine.handler();

  let instances: InstanceDirectory | undefined;
  let rooms: RoomBroadcast | undefined;
  const stop = () => {
    socketServer.close();
    if (instances) {
      void instances.leave();
    }
    if (rooms) {
      void rooms.leave();
    }
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  if (store) {
    const id = crypto.randomUUID();
    instances = new InstanceDirectory(store, id);
    rooms = new RoomBroadcast(
      store,
      id,
      (room, event, data) => {
        socketServer.deliver(room, event, data);
      },
      (sessionId) => {
        socketServer.disconnectSession(sessionId);
      }
    );
    socketServer.relayRooms((room, event, data) => {
      void rooms?.publish(room, event, data).catch((error: unknown) => {
        console.error('realtime publish failed', { error, event, id: publishedId(data), room });
      });
    });
    bindSessionEnd((sessionId) => {
      void rooms?.publishSessionEnd(sessionId).catch((error: unknown) => {
        console.error(error);
      });
    });
    await instances.join();
    await rooms.join();
  }

  return {
    handleRequest(request: Request, server: Bun.Server<WebSocketData>) {
      return socketServer.engine.handleRequest(request, server);
    },
    idleTimeout: sockets.idleTimeout,
    websocket: sockets.websocket
  };
}
