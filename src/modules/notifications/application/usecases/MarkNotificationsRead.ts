import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { INotificationRepository } from '../../domain/repositories/INotification.repository';

export class MarkNotificationsRead {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  execute(recipientId: UserId) {
    return this.notificationRepository.markAllRead(recipientId);
  }
}
