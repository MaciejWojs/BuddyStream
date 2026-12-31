import { setTimeout } from 'node:timers/promises';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { type SqsQueue } from '@/infrastructure/queue/SqsQueue';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';
import { imageResultSchema } from '@/shared/media/imageJobs';

import { finishImage } from './finishImage';

const RETRY_MS = APP_CONFIG.domain.limits.images.retry_ms;

/**
 * Takes what the worker has done. Any instance may get it, not only the one that asked: the domain event then reaches
 * the instance with the connection of the user.
 */
export function startImageResults(
  repositories: IRepositoryFactory,
  events: IDomainEvents,
  results: Pick<SqsQueue, 'receive'>
) {
  const useCases = new UseCaseFactory(repositories, events);
  const stopped = new AbortController();

  async function run() {
    while (!stopped.signal.aborted) {
      try {
        await results.receive(
          (body) => finishImage(useCases, events, imageResultSchema.parse(JSON.parse(body))),
          stopped.signal
        );
      } catch (error) {
        if (!stopped.signal.aborted) {
          console.error('No results of images', error);
          await setTimeout(RETRY_MS, undefined, { signal: stopped.signal }).catch(() => {});
        }
      }
    }
  }
  const done = run();

  return {
    /** Settles when the results in progress are saved. */
    async stop() {
      stopped.abort();
      await done;
    }
  };
}
