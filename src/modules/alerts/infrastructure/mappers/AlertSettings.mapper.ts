import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertSettings } from '../../domain/entities/AlertSettings';
import { AlertMessage } from '../../domain/value-objects/AlertMessage';
import { AlertSettingsInsert, AlertSettingsSelect } from '../dao/IAlertSettings.dao';

export class AlertSettingsMapper {
  static toDomain(row: AlertSettingsSelect): AlertSettings {
    return new AlertSettings(
      new UserId(row.user_id),
      row.kind,
      row.enabled,
      new AlertMessage(row.message),
      row.image_key,
      row.sound_key,
      row.volume,
      row.sound_seconds
    );
  }

  static toPersistence(settings: AlertSettings): AlertSettingsInsert {
    return {
      user_id: settings.streamerId.value,
      kind: settings.kind,
      enabled: settings.enabled,
      message: settings.message.value,
      image_key: settings.imageKey,
      sound_key: settings.soundKey,
      sound_seconds: settings.soundSeconds,
      volume: settings.volume
    };
  }
}
