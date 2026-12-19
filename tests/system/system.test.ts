import { describe, expect, it, spyOn } from 'bun:test';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { SystemState } from '@/modules/system/application/SystemState';

import { appTest } from '../appTestContext';

function get(system: SystemState, path: string) {
  return createHttpApp(appTest().repositories, appTest().events, system).request(`/api/v1/system${path}`);
}

async function quietly<T>(run: () => Promise<T>) {
  const logged = spyOn(console, 'error').mockImplementation(() => {});
  try {
    return await run();
  } finally {
    logged.mockRestore();
  }
}

describe('system', () => {
  it('is alive but not ready while starting', async () => {
    const system = new SystemState();

    const live = await get(system, '/health/live');
    expect(live.status).toBe(200);
    expect(await live.json()).toEqual({ phase: 'starting' });
    expect((await get(system, '/health/ready')).status).toBe(503);
  });

  it('is ready once started with every check passing', async () => {
    const system = new SystemState({ database: async () => {} });
    system.markReady();

    const ready = await get(system, '/health/ready');

    expect(ready.status).toBe(200);
    expect(await ready.json()).toEqual({ checks: { database: true }, phase: 'ready', ready: true });
  });

  it('loses readiness with a dependency, stays alive, and recovers', async () => {
    let up = false;
    const system = new SystemState({
      database: async () => {
        if (!up) {
          throw new Error('connection refused');
        }
      }
    });
    system.markReady();

    const down = await quietly(async () => get(system, '/health/ready'));
    expect(down.status).toBe(503);
    expect(await down.json()).toEqual({ checks: { database: false }, phase: 'ready', ready: false });
    expect((await get(system, '/health/live')).status).toBe(200);

    up = true;
    expect((await get(system, '/health/ready')).status).toBe(200);
  });

  it('does not wait forever for a check that hangs', async () => {
    const system = new SystemState({ database: () => new Promise(() => {}) }, 5);
    system.markReady();

    expect((await quietly(() => system.readiness())).ready).toBe(false);
  });

  it('stays out of traffic once it is stopping', async () => {
    const system = new SystemState();
    system.markStopping();
    system.markReady();

    expect((await get(system, '/health/ready')).status).toBe(503);
    expect((await get(system, '/health/live')).status).toBe(200);
  });

  it('tells its name and version', async () => {
    const info = await get(new SystemState(), '/info');

    expect(await info.json()).toEqual({ name: APP_CONFIG.core.appName, version: APP_CONFIG.core.appVersion });
  });
});
