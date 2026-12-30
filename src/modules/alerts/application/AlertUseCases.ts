import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChangeAlertImage } from './ChangeAlertImage';
import { ChangeAlertSettings } from './ChangeAlertSettings';
import { ChangeAlertSound } from './ChangeAlertSound';
import { FindAlertStreamer } from './FindAlertStreamer';
import { ListAlertSettings } from './ListAlertSettings';
import { RaiseAlert } from './RaiseAlert';
import { SaveAlertImage } from './SaveAlertImage';

export class AlertUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  changeAlertImage() {
    return new ChangeAlertImage(this.repositories.imageUploads());
  }

  changeAlertSettings() {
    return new ChangeAlertSettings(this.repositories.alertSettingsRepository());
  }

  changeAlertSound() {
    return new ChangeAlertSound(this.repositories.alertSettingsRepository(), this.repositories.mediaStorage());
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

  saveAlertImage() {
    return new SaveAlertImage(this.repositories.alertSettingsRepository(), this.repositories.mediaStorage());
  }
}
