import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind, alertKinds } from '../../domain/AlertKind';
import { AlertSettings } from '../../domain/entities/AlertSettings';
import { IAlertSettingsRepository } from '../../domain/repositories/IAlertSettings.repository';
import { IAlertSettingsDao } from '../dao/IAlertSettings.dao';
import { AlertSettingsMapper } from '../mappers/AlertSettings.mapper';

export class AlertSettingsRepository implements IAlertSettingsRepository {
  constructor(private readonly alertSettingsDao: IAlertSettingsDao) {}

  async change(streamerId: UserId, kind: AlertKind, decide: (settings: AlertSettings) => AlertSettings) {
    const defaults = AlertSettingsMapper.toPersistence(AlertSettings.default(streamerId, kind));
    const previous = await this.alertSettingsDao.change(defaults, (current) =>
      AlertSettingsMapper.toPersistence(decide(AlertSettingsMapper.toDomain(current)))
    );
    return AlertSettingsMapper.toDomain(previous);
  }

  async find(streamerId: UserId, kind: AlertKind) {
    const settings = await this.findAll(streamerId);
    return settings.find((each) => each.kind === kind)!;
  }

  async findAll(streamerId: UserId) {
    const rows = await this.alertSettingsDao.findByUserId(streamerId.value);
    return alertKinds.map((kind) => {
      const row = rows.find((each) => each.kind === kind);
      return row ? AlertSettingsMapper.toDomain(row) : AlertSettings.default(streamerId, kind);
    });
  }
}
