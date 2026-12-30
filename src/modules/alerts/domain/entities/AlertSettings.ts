import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../AlertKind';
import { AlertMessage, NICK } from '../value-objects/AlertMessage';

const DEFAULT_VOLUME = APP_CONFIG.domain.limits.alerts.default_volume_percent;

const defaults: Record<AlertKind, { enabled: boolean; message: AlertMessage }> = {
  // Being shown on the stream may be just what a banned user wants.
  ban: { enabled: false, message: new AlertMessage(`${NICK} dostaje blokadę na czacie`) },
  follow: { enabled: true, message: new AlertMessage(`${NICK} obserwuje kanał`) },
  moderator: { enabled: true, message: new AlertMessage(`${NICK} dołącza do moderatorów`) }
};

export class AlertSettings {
  constructor(
    readonly streamerId: UserId,
    readonly kind: AlertKind,
    readonly enabled: boolean,
    readonly message: AlertMessage,
    readonly imageKey: string | null,
    readonly soundKey: string | null,
    /** Of the sound, in percent. Above 100 it is louder than in the file. */
    readonly volume: number
  ) {}

  static default(streamerId: UserId, kind: AlertKind) {
    const { enabled, message } = defaults[kind];
    return new AlertSettings(streamerId, kind, enabled, message, null, null, DEFAULT_VOLUME);
  }

  change(enabled: boolean, message: AlertMessage, volume: number) {
    return new AlertSettings(this.streamerId, this.kind, enabled, message, this.imageKey, this.soundKey, volume);
  }

  changeImage(imageKey: string | null) {
    return new AlertSettings(
      this.streamerId,
      this.kind,
      this.enabled,
      this.message,
      imageKey,
      this.soundKey,
      this.volume
    );
  }

  changeSound(soundKey: string | null) {
    return new AlertSettings(
      this.streamerId,
      this.kind,
      this.enabled,
      this.message,
      this.imageKey,
      soundKey,
      this.volume
    );
  }
}
