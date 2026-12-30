import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { FindAlertStreamer } from './FindAlertStreamer';
import { RaiseAlert } from './RaiseAlert';

export class AlertUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  findAlertStreamer() {
    return new FindAlertStreamer(this.repositories.userRepository());
  }

  raiseAlert() {
    return new RaiseAlert(this.repositories.userRepository(), this.events);
  }
}
