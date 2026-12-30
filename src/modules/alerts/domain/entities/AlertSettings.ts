import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../AlertKind';
import { AlertMessage, NICK } from '../value-objects/AlertMessage';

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
    readonly soundKey: string | null
  ) {}

  static default(streamerId: UserId, kind: AlertKind) {
    const { enabled, message } = defaults[kind];
    return new AlertSettings(streamerId, kind, enabled, message, null, null);
  }

  change(enabled: boolean, message: AlertMessage) {
    return new AlertSettings(this.streamerId, this.kind, enabled, message, this.imageKey, this.soundKey);
  }

  changeImage(imageKey: string | null) {
    return new AlertSettings(this.streamerId, this.kind, this.enabled, this.message, imageKey, this.soundKey);
  }

  changeSound(soundKey: string | null) {
    return new AlertSettings(this.streamerId, this.kind, this.enabled, this.message, this.imageKey, soundKey);
  }
}
