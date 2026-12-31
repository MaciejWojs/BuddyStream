import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { ListNotifications } from './usecases/ListNotifications';
import { MarkNotificationsRead } from './usecases/MarkNotificationsRead';

export class NotificationUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  listNotifications() {
    return new ListNotifications(this.repositories.notificationRepository());
  }

  markNotificationsRead() {
    return new MarkNotificationsRead(this.repositories.notificationRepository());
  }
}
