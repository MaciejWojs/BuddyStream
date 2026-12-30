import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChangeAlertSettings } from './ChangeAlertSettings';
import { FindAlertStreamer } from './FindAlertStreamer';
import { ListAlertSettings } from './ListAlertSettings';
import { RaiseAlert } from './RaiseAlert';

export class AlertUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  changeAlertSettings() {
    return new ChangeAlertSettings(this.repositories.alertSettingsRepository());
  }

  findAlertStreamer() {
    return new FindAlertStreamer(this.repositories.userRepository());
  }

  listAlertSettings() {
    return new ListAlertSettings(this.repositories.alertSettingsRepository());
  }

  raiseAlert() {
    return new RaiseAlert(this.repositories.alertSettingsRepository(), this.repositories.userRepository(), this.events);
  }
}
