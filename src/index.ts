import 'zod/compile';

import type { WebSocketData } from '@socket.io/bun-engine';

import { createHttpApp } from './bootstrap/createHttpApp';
import { startRealtime } from './bootstrap/startRealtime';
import { initalizeConfig } from './config';

initalizeConfig();
const realtime = await startRealtime();
const app = createHttpApp();

export default {
  fetch(request: Request, server: Bun.Server<WebSocketData>) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/socket.io/')) {
      return realtime.handleRequest(request, server);
    }
    return app.fetch(request, server);
  },
  idleTimeout: realtime.idleTimeout,
  websocket: realtime.websocket
};
