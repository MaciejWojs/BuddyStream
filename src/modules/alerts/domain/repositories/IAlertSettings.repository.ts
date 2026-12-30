import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../AlertKind';
import { AlertSettings } from '../entities/AlertSettings';

export interface IAlertSettingsRepository {
  /** Two changes at once wait for each other. Gives the settings from before the change. */
  change(
    streamerId: UserId,
    kind: AlertKind,
    decide: (settings: AlertSettings) => AlertSettings
  ): Promise<AlertSettings>;
  /** Without saved settings gives the default ones. */
  find(streamerId: UserId, kind: AlertKind): Promise<AlertSettings>;
  /** One for each kind. */
  findAll(streamerId: UserId): Promise<AlertSettings[]>;
}
