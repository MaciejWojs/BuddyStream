import 'zod/compile';

import type { WebSocketData } from '@socket.io/bun-engine';
import { sql } from 'drizzle-orm';

import { createHttpApp } from './bootstrap/createHttpApp';
import { startRealtime } from './bootstrap/startRealtime';
import { initalizeConfig } from './config';
import { db } from './infrastructure/db/client';
import { productionRepositories } from './infrastructure/factories/productionRepositories';
import { SystemState } from './modules/system/application/SystemState';

async function main() {
  initalizeConfig();
  const repositories = productionRepositories();
  const system = new SystemState({ database: () => db.execute(sql`select 1`) });
  const realtime = startRealtime(repositories);
  const app = createHttpApp(repositories, system);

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

  process.once('SIGTERM', () => system.markStopping());
  process.once('SIGINT', () => system.markStopping());

  // The server already listens, so that the liveness probe has an answer while Valkey is unavailable.
  await realtime.joined;
  system.markReady();
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
