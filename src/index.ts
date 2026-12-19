import 'zod/compile';

import type { WebSocketData } from '@socket.io/bun-engine';

import { createHttpApp } from './bootstrap/createHttpApp';
import { startRealtime } from './bootstrap/startRealtime';
import { initalizeConfig } from './config';
import { EnvProvider } from './config/runtime/EnvProvider';
import { DomainEvents } from './infrastructure/events/DomainEvents';
import { productionRepositories } from './infrastructure/factories/productionRepositories';
import { createKeyValueStore } from './infrastructure/key-value/KeyValueStore';

async function main() {
  initalizeConfig();
  const valkeyUrl = EnvProvider.getInstance().get('VALKEY_URL');
  const store = valkeyUrl ? createKeyValueStore(valkeyUrl) : undefined;
  const repositories = productionRepositories(store);
  const events = new DomainEvents();
  const realtime = await startRealtime(repositories, events, store);
  const app = createHttpApp(repositories, events);

  Bun.serve({
    fetch(request: Request, server: Bun.Server<WebSocketData>) {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/socket.io/')) {
        return realtime.handleRequest(request, server);
      }
      return app.fetch(request, server);
    },
    idleTimeout: realtime.idleTimeout,
    websocket: realtime.websocket
  });
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
