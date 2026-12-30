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
    readonly message: AlertMessage
  ) {}

  static default(streamerId: UserId, kind: AlertKind) {
    const { enabled, message } = defaults[kind];
    return new AlertSettings(streamerId, kind, enabled, message);
  }

  change(enabled: boolean, message: AlertMessage) {
    return new AlertSettings(this.streamerId, this.kind, enabled, message);
  }
}
