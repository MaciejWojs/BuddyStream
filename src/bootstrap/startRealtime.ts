import type { WebSocketData } from '@socket.io/bun-engine';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';
import { memoryExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { type Metrics } from '@/infrastructure/metrics/Metrics';
import { alertEvents, chatOverlayEvents, userEvents } from '@/infrastructure/sse/UserEvents';
import { showSocketEvents } from '@/infrastructure/ws/showSocketEvents';
import { SocketServer } from '@/infrastructure/ws/SocketServer';
import { broadcastAlerts } from '@/modules/alerts/api/alertBroadcast';
import { playAlerts } from '@/modules/alerts/api/playAlerts';
import { raiseAlerts } from '@/modules/alerts/api/raiseAlerts';
import { authAckEvents, authIncomingEvents } from '@/modules/auth/api/auth.events';
import { registerAuthSocket } from '@/modules/auth/api/auth.socket';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { chatAckEvents, chatIncomingEvents, chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { type ChatSocketDeps, registerChatSocket } from '@/modules/chat/api/chat.socket';
import { chatAdmission, memoryRateCounter } from '@/modules/chat/api/chatAdmission';
import { broadcastChat } from '@/modules/chat/api/chatBroadcast';
import { broadcastChatOverlay } from '@/modules/chat/api/chatOverlayBroadcast';
import { announceChatPermissions } from '@/modules/chat/api/chatPermissions';
import { countGuest } from '@/modules/streams/api/countGuest';
import { streamOutgoingEvents } from '@/modules/streams/api/stream.events';
import { broadcastStreams } from '@/modules/streams/api/streamBroadcast';
import { endedSessions } from '@/shared/api/endedSessions';

import { startViewerReports } from './startViewerReports';

const socketEvents = {
  ack: { ...authAckEvents, ...chatAckEvents },
  incoming: { ...authIncomingEvents, ...chatIncomingEvents },
  outgoing: { ...chatOutgoingEvents, ...streamOutgoingEvents }
};

export function startRealtime(
  repositories: IRepositoryFactory,
  events: DomainEvents,
  metrics: Metrics,
  store?: IKeyValueStore
) {
  showSocketEvents(socketEvents);
  const env = EnvProvider.getInstance();
  const useCases = new UseCaseFactory(repositories, events);
  const refreshTokens = repositories.refreshTokenRepository();
  const socketServer = new SocketServer(
    {
      incoming: socketEvents.incoming,
      outgoing: socketEvents.outgoing
    },
    async (sessionId) => {
      const token = await refreshTokens.findById(new RefreshTokenId(sessionId));
      return token?.isActive() ?? false;
    },
    (...command) => metrics.socketCommandHandled(...command)
  );
  broadcastAlerts(events, alertEvents, userEvents, env.get('ASSETS_URL'));
  playAlerts(events, useCases.alerts.playNextAlert());
  raiseAlerts(events, useCases.alerts.raiseAlert(), repositories.channelRepository(), store ?? memoryExpiringStore());
  broadcastChat(events, socketServer);
  broadcastChatOverlay(events, chatOverlayEvents, useCases.chat.findChatStreamer(), useCases.chat.findLiveChat());
  announceChatPermissions(events, socketServer, useCases.chat.getChatAccess());
  broadcastStreams(events, userEvents, socketServer);
  const chatDeps: ChatSocketDeps = {
    admission: chatAdmission(store ?? memoryRateCounter()),
    blockChatUser: useCases.chat.blockChatUser(),
    editChatMessage: useCases.chat.editChatMessage(),
    getStreamChannel: useCases.chat.getStreamChannel(),
    joinChat: useCases.chat.joinChat(),
    listChatModeration: useCases.chat.listChatModeration(),
    reactToStream: useCases.chat.reactToStream(),
    removeChatMessage: useCases.chat.removeChatMessage(),
    restoreChatMessage: useCases.chat.restoreChatMessage(),
    sendChatMessage: useCases.chat.sendChatMessage(),
    unblockChatUser: useCases.chat.unblockChatUser()
  };
  const getStream = useCases.streams.getStream();
  socketServer.start(
    (socket) => {
      registerAuthSocket(socket, socketServer);
      registerChatSocket(socket, socketServer, chatDeps);
    },
    (guest) => void countGuest(guest, getStream),
    env.get('CLIENT_ORIGIN')
  );
  const sockets = socketServer.engine.handler();
  const viewerReports = startViewerReports(socketServer, useCases.statistics.reportViewers());

  events.onEveryInstance('image.processed', (data) => {
    userEvents.send([data.context.userId], { data, id: crypto.randomUUID(), type: 'image_processed' });
  });
  events.onEveryInstance('auth.session.ended', ({ sessionId }) => {
    endedSessions.add(sessionId.value);
    socketServer.disconnectSession(sessionId.value);
    userEvents.closeSession(sessionId.value);
  });
  const joined = store ? events.join(store, crypto.randomUUID()) : Promise.resolve();

  return {
    /** The open connections of this instance. */
    connections: () => ({
      chat: socketServer.connections,
      sse: userEvents.connections + alertEvents.connections + chatOverlayEvents.connections
    }),
    handleRequest(request: Request, server: Bun.Server<WebSocketData>) {
      return socketServer.engine.handleRequest(request, server);
    },
    idleTimeout: sockets.idleTimeout,
    /** Settles once the instance hears the others. It waits for Valkey for as long as it takes. */
    joined,
    /** Closes the chat and SSE connections. The clients reconnect to another instance. */
    stop() {
      viewerReports.stop();
      socketServer.close();
      userEvents.close();
      alertEvents.close();
      chatOverlayEvents.close();
    },
    websocket: sockets.websocket
  };
}
