export type SystemPhase = 'ready' | 'starting' | 'stopping';

export type SystemCheck = () => Promise<unknown>;

export type Readiness = {
  checks: Record<string, boolean>;
  phase: SystemPhase;
  ready: boolean;
};

const CHECK_TIMEOUT_MS = 2000;

/**
 * Whether this instance should get traffic. Register here only what every request needs: a failed check takes the
 * instance out of traffic, but never restarts it, because a restart does not repair a database.
 */
export class SystemState {
  private current: SystemPhase = 'starting';

  constructor(
    private readonly checks: Record<string, SystemCheck> = {},
    private readonly timeoutMs = CHECK_TIMEOUT_MS
  ) {}

  markReady() {
    // A slow start must not undo a shutdown that has already begun.
    if (this.current === 'starting') {
      this.current = 'ready';
    }
  }

  markStopping() {
    this.current = 'stopping';
  }

  private async passes(name: string, check: SystemCheck) {
    try {
      await Promise.race([
        check(),
        Bun.sleep(this.timeoutMs).then(() => {
          throw new Error('timed out');
        })
      ]);
      return true;
    } catch (error) {
      console.error(`readiness check failed: ${name}`, error);
      return false;
    }
  }

  get phase(): SystemPhase {
    return this.current;
  }

  async readiness(): Promise<Readiness> {
    const results = await Promise.all(
      Object.entries(this.checks).map(async ([name, check]) => [name, await this.passes(name, check)] as const)
    );
    return {
      checks: Object.fromEntries(results),
      phase: this.current,
      ready: this.current === 'ready' && results.every(([, passed]) => passed)
    };
  }
}
