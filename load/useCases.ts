import { DbDaoFactory } from '@/infrastructure/factories/DbDaoFactory';
import { RepositoryFactory } from '@/infrastructure/factories/RepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

const unused = () => Promise.reject(new Error('The load tests have no storage'));

/** Without IVS, whatever `.env` says: a test must not create real channels. */
export const repositories = new RepositoryFactory(
  new DbDaoFactory(),
  { delete: unused, upload: unused },
  { send: unused }
);

export const loadUseCases = (events: IDomainEvents) => new UseCaseFactory(repositories, events);
