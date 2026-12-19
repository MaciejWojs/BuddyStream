import type { WebSocketData } from '@socket.io/bun-engine';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { InstanceDirectory } from '@/infrastructure/instances/InstanceDirectory';
import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';
import { showSocketEvents } from '@/infrastructure/ws/showSocketEvents';
import { SocketServer } from '@/infrastructure/ws/SocketServer';
import { authAckEvents, authIncomingEvents } from '@/modules/auth/api/auth.events';
import { registerAuthSocket } from '@/modules/auth/api/auth.socket';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { chatAckEvents, chatIncomingEvents, chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { type ChatSocketDeps, registerChatSocket } from '@/modules/chat/api/chat.socket';
import { chatAdmission, memoryRateCounter } from '@/modules/chat/api/chatAdmission';
import { broadcastChat } from '@/modules/chat/api/chatBroadcast';

const socketEvents = {
  ack: { ...authAckEvents, ...chatAckEvents },
  incoming: { ...authIncomingEvents, ...chatIncomingEvents },
  outgoing: { ...chatOutgoingEvents }
};

export async function startRealtime(repositories: IRepositoryFactory, events: DomainEvents, store?: IKeyValueStore) {
  showSocketEvents(socketEvents);
  const env = EnvProvider.getInstance();
  const useCases = new UseCaseFactory(repositories, events);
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
  broadcastChat(events, socketServer);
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
  events.onEveryInstance('auth.session.ended', ({ sessionId }) => {
    socketServer.disconnectSession(sessionId.value);
  });
  const stop = () => {
    socketServer.close();
    if (instances) {
      void instances.leave();
    }
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  if (store) {
    const id = crypto.randomUUID();
    instances = new InstanceDirectory(store, id);
    await instances.join();
    await events.join(store, id);
  }

  return {
    handleRequest(request: Request, server: Bun.Server<WebSocketData>) {
      return socketServer.engine.handleRequest(request, server);
    },
    idleTimeout: sockets.idleTimeout,
    websocket: sockets.websocket
  };
}
