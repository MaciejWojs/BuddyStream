import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { INotificationRepository } from '../../domain/repositories/INotification.repository';
import { oldestStored } from '../oldestStored';

const MAX_LISTED = APP_CONFIG.domain.limits.notifications.max_listed;

export class ListNotifications {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  execute(recipientId: UserId) {
    return this.notificationRepository.findRecent(recipientId, oldestStored(), MAX_LISTED);
  }
}
