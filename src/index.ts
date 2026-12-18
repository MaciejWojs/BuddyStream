import 'zod/compile';

import type { WebSocketData } from '@socket.io/bun-engine';
import { sql } from 'drizzle-orm';

import { createHttpApp } from './bootstrap/createHttpApp';
import { startRealtime } from './bootstrap/startRealtime';
import { initalizeConfig } from './config';
import { db } from './infrastructure/db/client';
import { productionRepositories } from './infrastructure/factories/productionRepositories';
import { SystemState } from './modules/system/application/SystemState';

// Below the 30 s after which Kubernetes kills the container.
const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main() {
  initalizeConfig();
  const repositories = productionRepositories();
  const system = new SystemState({ database: () => db.execute(sql`select 1`) });
  const realtime = startRealtime(repositories);
  const app = createHttpApp(repositories, system);

  const server = Bun.serve({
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

  const stop = async () => {
    system.markStopping();
    setTimeout(() => {
      console.error('Shutdown timed out');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    // Stops accepting connections at once and settles when the requests in progress are done.
    const drained = server.stop();
    await realtime.stop();
    await drained;
    await db.$client.close({ timeout: SHUTDOWN_TIMEOUT_MS / 1000 });
    process.exit(0);
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);

  // The server already listens, so that the liveness probe has an answer while Valkey is unavailable.
  await realtime.joined;
  system.markReady();
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
