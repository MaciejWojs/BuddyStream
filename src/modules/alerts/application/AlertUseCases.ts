import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChangeAlertImage } from './ChangeAlertImage';
import { ChangeAlertSettings } from './ChangeAlertSettings';
import { ChangeAlertSound } from './ChangeAlertSound';
import { ClearAlertQueue } from './ClearAlertQueue';
import { FindAlertQueue } from './FindAlertQueue';
import { FindAlertStreamer } from './FindAlertStreamer';
import { ListAlertSettings } from './ListAlertSettings';
import { PlayNextAlert } from './PlayNextAlert';
import { RaiseAlert } from './RaiseAlert';
import { RemoveQueuedAlert } from './RemoveQueuedAlert';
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

  clearAlertQueue() {
    return new ClearAlertQueue(this.repositories.alertQueue(), this.playNextAlert());
  }

  findAlertQueue() {
    return new FindAlertQueue(this.repositories.alertQueue());
  }

  findAlertStreamer() {
    return new FindAlertStreamer(this.repositories.userRepository());
  }

  listAlertSettings() {
    return new ListAlertSettings(this.repositories.alertSettingsRepository());
  }

  playNextAlert() {
    return new PlayNextAlert(this.repositories.alertQueue(), this.events);
  }

  raiseAlert() {
    return new RaiseAlert(
      this.repositories.alertSettingsRepository(),
      this.repositories.userRepository(),
      this.repositories.alertQueue(),
      this.playNextAlert()
    );
  }

  removeQueuedAlert() {
    return new RemoveQueuedAlert(this.repositories.alertQueue(), this.playNextAlert(), this.events);
  }

  saveAlertImage() {
    return new SaveAlertImage(this.repositories.alertSettingsRepository(), this.repositories.mediaStorage());
  }
}
