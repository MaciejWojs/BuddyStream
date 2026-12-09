import 'zod/compile';

import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import type { WebSocketData } from '@socket.io/bun-engine';
import { showRoutes } from 'hono/dev';

import { initalizeConfig } from './config';
import { APP_CONFIG } from './config/compilation-time/APP_CONFIG';
import { EnvProvider } from './config/runtime/EnvProvider';
import { db } from './infrastructure/db/client';
import { InstanceDirectory } from './infrastructure/instances/InstanceDirectory';
import { createKeyValueStore } from './infrastructure/key-value/KeyValueStore';
import { bindSessionEnd, bindSocketServer } from './infrastructure/ws/currentSocketServer';
import { RoomBroadcast } from './infrastructure/ws/RoomBroadcast';
import { SocketServer } from './infrastructure/ws/SocketServer';
import { authIncomingEvents } from './modules/auth/api/auth.events';
import authRouter from './modules/auth/api/auth.routes';
import { registerAuthSocket } from './modules/auth/api/auth.socket';
import { RefreshTokenId } from './modules/auth/domain/value-objects/RefreshTokenId';
import { RefreshTokenDao } from './modules/auth/infrastructure/dao/RefreshToken.dao';
import { RefreshTokenRepository } from './modules/auth/infrastructure/repository/RefreshToken.repository';
import { chatIncomingEvents, chatOutgoingEvents } from './modules/chat/api/chat.events';
import { type ChatSocketDeps, registerChatSocket } from './modules/chat/api/chat.socket';
import { chatAdmission, memoryRateCounter } from './modules/chat/api/chatAdmission';
import { ListRecentChatMessages } from './modules/chat/application/usecases/ListRecentChatMessages';
import { SendChatMessage } from './modules/chat/application/usecases/SendChatMessage';
import { ChatMessageDao } from './modules/chat/infrastructure/dao/ChatMessage.dao';
import { ChatMessageRepository } from './modules/chat/infrastructure/repository/ChatMessage.repository';
import followsRouter from './modules/follows/api/follows.routes';
import { StreamDao } from './modules/streams/infrastructure/dao/Stream.dao';
import { StreamRepository } from './modules/streams/infrastructure/repository/Stream.repository';
import usersRouter from './modules/users/api/users.routes';
import { injectJwtPayload } from './shared/api/middleware/injectJwtPayload';
import { ENV } from './shared/types/HonoENV';

initalizeConfig();
const env = EnvProvider.getInstance();
const streams = new StreamRepository(new StreamDao(db));
const chatMessages = new ChatMessageRepository(new ChatMessageDao(db));
const listRecentChatMessages = new ListRecentChatMessages(chatMessages);
const sendChatMessage = new SendChatMessage(chatMessages, streams);
const refreshTokens = new RefreshTokenRepository(new RefreshTokenDao(db));
const socketServer = new SocketServer(
  {
    incoming: { ...authIncomingEvents, ...chatIncomingEvents },
    outgoing: { ...chatOutgoingEvents }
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
  listRecentChatMessages,
  sendChatMessage,
  streams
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

const app = new OpenAPIHono<ENV>().basePath('/api/v1');

app.use('*', injectJwtPayload);

app.get('/', (c) => {
  return c.text('Hello Hono!');
});

app.openAPIRegistry.registerComponent('securitySchemes', 'AccessTokenCookie', {
  type: 'apiKey',
  in: 'cookie',
  name: 'accessToken',
  description: 'JWT access token sent as an HttpOnly cookie'
});

app.openAPIRegistry.registerComponent('securitySchemes', 'RefreshTokenCookie', {
  type: 'apiKey',
  in: 'cookie',
  name: 'refreshToken',
  description: 'Refresh token for refreshing the access token'
});

app.doc31('/docs', (_c) => ({
  openapi: '3.2.0',
  info: {
    version: APP_CONFIG.core.appVersion,
    title: APP_CONFIG.core.appName,
    description: APP_CONFIG.core.appDescription
  }
}));
app.get(
  '/docs/scalar',
  Scalar({
    url: '/api/v1/docs',
    layout: 'classic',
    defaultOpenAllTags: true,
    theme: 'bluePlanet'
  })
);

app.route('/auth', authRouter);
app.route('/users', usersRouter);
app.route('/users', followsRouter);

showRoutes(app);

function publishedId(data: unknown): unknown {
  if (typeof data !== 'object' || data === null || !('id' in data)) {
    return undefined;
  }
  return data.id;
}

export default {
  fetch(request: Request, server: Bun.Server<WebSocketData>) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/socket.io/')) {
      return socketServer.engine.handleRequest(request, server);
    }
    return app.fetch(request, server);
  },
  idleTimeout: sockets.idleTimeout,
  websocket: sockets.websocket
};
