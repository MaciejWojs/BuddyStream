import 'zod/compile';

import type { WebSocketData } from '@socket.io/bun-engine';
import { sql } from 'drizzle-orm';

import { createHttpApp } from './bootstrap/createHttpApp';
import { seedDatabase } from './bootstrap/seedDatabase';
import { startImageResults } from './bootstrap/startImageResults';
import { startMetrics } from './bootstrap/startMetrics';
import { startRealtime } from './bootstrap/startRealtime';
import { startStreamSync } from './bootstrap/startStreamSync';
import { initalizeConfig } from './config';
import { APP_CONFIG } from './config/compilation-time/APP_CONFIG';
import { EnvProvider } from './config/runtime/EnvProvider';
import { db } from './infrastructure/db/client';
import { DomainEvents } from './infrastructure/events/DomainEvents';
import { imageQueues, productionRepositories } from './infrastructure/factories/productionRepositories';
import { createKeyValueStore } from './infrastructure/key-value/KeyValueStore';
import { Metrics } from './infrastructure/metrics/Metrics';
import { SystemHealth } from './modules/system/application/SystemHealth';

async function main() {
  initalizeConfig();
  const valkeyUrl = EnvProvider.getInstance().get('VALKEY_URL');
  const store = valkeyUrl ? createKeyValueStore(valkeyUrl) : undefined;
  const repositories = productionRepositories(store);
  const metrics = new Metrics();
  const events = new DomainEvents((...delivery) => metrics.eventDelivered(...delivery));
  const system = new SystemHealth({ database: () => db.execute(sql`select 1`) });
  const realtime = startRealtime(repositories, events, metrics, store);
  const app = createHttpApp(repositories, events, system, store, metrics);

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

  const metricsServer = startMetrics(metrics, realtime.connections);
  const streamSync = startStreamSync(repositories, events);
  const imageResults = startImageResults(repositories, events, imageQueues().results);

  const stop = async () => {
    system.markStopping();
    setTimeout(() => {
      console.error('Shutdown timed out');
      process.exit(1);
    }, APP_CONFIG.system.shutdown_timeout_ms);

    // Stops accepting connections at once and settles when the requests in progress are done.
    const drained = server.stop();
    realtime.stop();
    await Promise.all([drained, streamSync.stop(), imageResults.stop(), metricsServer?.stop()]);
    await db.$client.close({ timeout: APP_CONFIG.system.shutdown_timeout_ms / 1000 });
    process.exit(0);
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);

  // The server already listens, so that the liveness probe has an answer while Valkey is unavailable.
  await realtime.joined;
  system.markReady();
}

// `app seed` is the job that runs after the migrations.
const run = process.argv[2] === 'seed' ? seedDatabase : main;

void run().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
