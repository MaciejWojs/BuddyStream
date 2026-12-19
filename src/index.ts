import 'zod/compile';

import type { WebSocketData } from '@socket.io/bun-engine';

import { createHttpApp } from './bootstrap/createHttpApp';
import { startRealtime } from './bootstrap/startRealtime';
import { initalizeConfig } from './config';
import { EnvProvider } from './config/runtime/EnvProvider';
import { productionRepositories } from './infrastructure/factories/productionRepositories';
import { createKeyValueStore } from './infrastructure/key-value/KeyValueStore';

async function main() {
  initalizeConfig();
  const valkeyUrl = EnvProvider.getInstance().get('VALKEY_URL');
  const store = valkeyUrl ? createKeyValueStore(valkeyUrl) : undefined;
  const repositories = productionRepositories(store);
  const realtime = await startRealtime(repositories, store);
  const app = createHttpApp(repositories);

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
