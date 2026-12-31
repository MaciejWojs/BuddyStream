import { setTimeout } from 'node:timers/promises';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

/**
 * Asks IVS again and again which channels are live, and S3 for the finished recordings. Every instance does it and the
 * row lock picks the one that acts.
 */
export function startStreamSync(
  repositories: IRepositoryFactory,
  events: IDomainEvents,
  intervalMs: number = APP_CONFIG.domain.limits.streams.sync_interval_ms
) {
  const { streams } = new UseCaseFactory(repositories, events);
  const sync = streams.syncLiveStreams();
  const syncRecordings = streams.syncRecordings();
  const stopped = new AbortController();

  async function run() {
    while (sync && !stopped.signal.aborted) {
      try {
        await sync.execute();
      } catch (error) {
        console.error('stream sync failed', error);
      }
      try {
        await syncRecordings?.execute();
      } catch (error) {
        console.error('recording sync failed', error);
      }
      await pause(intervalMs, stopped.signal);
    }
  }
  const done = run();

  return {
    /** Settles when the round in progress is over. */
    async stop() {
      stopped.abort();
      await done;
    }
  };
}

async function pause(ms: number, signal: AbortSignal) {
  await setTimeout(ms, undefined, { signal }).catch(() => {});
}
