import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

import { SystemState } from './SystemState';

type HealthCheck = () => Promise<unknown>;

/**
 * Whether this instance should get traffic. Register here only what every request needs: a failed check takes the
 * instance out of traffic, but never restarts it, because a restart does not repair a database.
 */
export class SystemHealth {
  private current = SystemState.STARTING;

  constructor(
    private readonly checks: Record<string, HealthCheck> = {},
    private readonly timeoutMs: number = APP_CONFIG.system.health_timeout_ms
  ) {}

  markReady() {
    // A slow start must not undo a shutdown that has already begun.
    if (this.current === SystemState.STARTING) {
      this.current = SystemState.READY;
    }
  }

  markStopping() {
    this.current = SystemState.STOPPING;
  }

  async readiness() {
    const results = await Promise.all(
      Object.entries(this.checks).map(
        async ([name, check]) => [name, await passes(name, check, this.timeoutMs)] as const
      )
    );
    return {
      checks: Object.fromEntries(results),
      ready: this.current === SystemState.READY && results.every(([, passed]) => passed),
      state: this.current
    };
  }

  get state() {
    return this.current;
  }
}

async function passes(name: string, check: HealthCheck, timeoutMs: number) {
  try {
    await Promise.race([
      check(),
      Bun.sleep(timeoutMs).then(() => {
        throw new Error('timed out');
      })
    ]);
    return true;
  } catch (error) {
    console.error(`readiness check failed: ${name}`, error);
    return false;
  }
}
