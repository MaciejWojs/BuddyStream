import { type UserId } from '@/modules/users/domain/value-objects/UserId';

import { type UserSettings } from './UserSettings';

export interface IUserSettingsRepository {
  /** Leaves what is not in `changes`. Returns all settings after the change. */
  change(userId: UserId, changes: Partial<UserSettings>): Promise<UserSettings>;
  /** The defaults for somebody who has not changed anything. */
  find(userId: UserId): Promise<UserSettings>;
}
