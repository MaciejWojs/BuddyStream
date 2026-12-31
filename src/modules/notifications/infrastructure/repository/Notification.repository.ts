import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { INotificationRepository } from '../../domain/repositories/INotification.repository';
import { INotificationDao } from '../dao/INotification.dao';

export class NotificationRepository implements INotificationRepository {
  constructor(private readonly notificationDao: INotificationDao) {}

  async addForFollowers(streamId: StreamId, followeeId: UserId) {
    const ids = await this.notificationDao.addForFollowers(streamId.value, followeeId.value);
    return ids.map((id) => new UserId(id));
  }

  deleteBefore(date: Date) {
    return this.notificationDao.deleteBefore(date);
  }

  async findRecent(recipientId: UserId, since: Date, limit: number) {
    const rows = await this.notificationDao.findRecent(recipientId.value, since, limit);
    return rows.map(({ owner, readAt, startedAt, streamId, title }) => ({
      isRead: readAt !== null,
      owner: { ...owner, id: new UserId(owner.id), username: new Username(owner.username) },
      startedAt,
      streamId: new StreamId(streamId),
      title
    }));
  }

  markAllRead(recipientId: UserId) {
    return this.notificationDao.markAllRead(recipientId.value);
  }
}
