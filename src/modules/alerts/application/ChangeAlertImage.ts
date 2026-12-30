import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type ImageUploads } from '@/shared/media/ImageUploads';

import { AlertKind } from '../domain/AlertKind';
import { AlertError } from '../domain/errors/AlertErrors';

const MAX_IMAGE_BYTES = APP_CONFIG.domain.limits.alerts.max_image_bytes;

/** The image changes later, in `SaveAlertImage`, when the worker has made its sizes. */
export class ChangeAlertImage {
  constructor(private readonly imageUploads: ImageUploads) {}

  async execute(streamerId: UserId, kind: AlertKind, image: Blob) {
    if (image.size > MAX_IMAGE_BYTES) {
      throw new AlertError('alert.image.too_large');
    }
    const context = { alert: kind, kind: 'alert', userId: streamerId.value } as const;
    if (!(await this.imageUploads.accept(image, 'alerts', streamerId.value, context))) {
      throw new AlertError('alert.image.invalid');
    }
  }
}
