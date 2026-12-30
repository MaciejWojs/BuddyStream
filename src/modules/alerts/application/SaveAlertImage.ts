import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { imageFiles } from '@/shared/media/imageFiles';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';

import { AlertKind } from '../domain/AlertKind';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';

export class SaveAlertImage {
  constructor(
    private readonly alertSettingsRepository: IAlertSettingsRepository,
    private readonly mediaStorage: IMediaStorage
  ) {}

  /** `null` removes the image. The keys grow with time, so one that took longer does not replace a newer one. */
  async execute(streamerId: UserId, kind: AlertKind, key: string | null) {
    const isOlder = (current: string | null) => !!key && !!current && current > key;
    const { imageKey: previous } = await this.alertSettingsRepository.change(streamerId, kind, (settings) =>
      isOlder(settings.imageKey) ? settings : settings.changeImage(key)
    );
    const unused = isOlder(previous) ? key : previous;
    if (unused && previous !== key) {
      await Promise.all(imageFiles(unused, 'alerts').map((file) => this.mediaStorage.delete(file)));
    }
    return !isOlder(previous);
  }
}
