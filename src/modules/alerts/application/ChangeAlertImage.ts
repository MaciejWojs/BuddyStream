import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';
import { withoutGifMetadata } from '@/shared/media/withoutGifMetadata';

import { AlertKind } from '../domain/AlertKind';
import { AlertError } from '../domain/errors/AlertErrors';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';

const MAX_IMAGE_BYTES = APP_CONFIG.domain.limits.alerts.max_image_bytes;

/** Without metadata, which could say where a photo was taken. Bun would keep only the first frame of a GIF. */
async function prepareImage(image: Blob) {
  if (image.size > MAX_IMAGE_BYTES) {
    throw new AlertError('alert.image.too_large');
  }
  try {
    const decoded = new Bun.Image(image);
    const { format } = await decoded.metadata();
    return format === 'gif'
      ? { content: withoutGifMetadata(await image.bytes()), extension: 'gif' }
      : { content: await decoded.webp().bytes(), extension: 'webp' };
  } catch {
    throw new AlertError('alert.image.invalid');
  }
}

export class ChangeAlertImage {
  constructor(
    private readonly alertSettingsRepository: IAlertSettingsRepository,
    private readonly mediaStorage: IMediaStorage
  ) {}

  /** `null` removes the image. */
  async execute(streamerId: UserId, kind: AlertKind, image: Blob | null) {
    const imageKey = image && (await this.store(streamerId, image));
    const previous = await this.alertSettingsRepository.change(streamerId, kind, (settings) =>
      settings.changeImage(imageKey)
    );
    if (previous.imageKey) {
      await this.mediaStorage.delete(previous.imageKey);
    }
    return imageKey;
  }

  private async store(streamerId: UserId, image: Blob) {
    const { content, extension } = await prepareImage(image);
    const key = `${mediaKey('alerts', streamerId.value)}.${extension}`;
    await this.mediaStorage.upload(async (file) => {
      await file(key).write(content);
    });
    return key;
  }
}
