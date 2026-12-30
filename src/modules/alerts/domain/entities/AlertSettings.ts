import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../AlertKind';
import { AlertMessage, NICK } from '../value-objects/AlertMessage';

const {
  default_volume_percent: DEFAULT_VOLUME,
  max_sound_seconds: MAX_SOUND_SECONDS,
  shown_seconds: SHOWN_SECONDS
} = APP_CONFIG.domain.limits.alerts;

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
    readonly volume: number,
    /** Rounded up. Missing also for the sounds from before it was saved. */
    readonly soundSeconds: number | null
  ) {}

  static default(streamerId: UserId, kind: AlertKind) {
    const { enabled, message } = defaults[kind];
    return new AlertSettings(streamerId, kind, enabled, message, null, null, DEFAULT_VOLUME, null);
  }

  change(enabled: boolean, message: AlertMessage, volume: number) {
    return this.with({ enabled, message, volume });
  }

  changeImage(imageKey: string | null) {
    return this.with({ imageKey });
  }

  changeSound(sound: { key: string; seconds: number } | null) {
    return this.with({ soundKey: sound?.key ?? null, soundSeconds: sound?.seconds ?? null });
  }

  /** An alert stays until its sound ends. */
  get shownSeconds() {
    return this.soundKey ? Math.max(SHOWN_SECONDS, this.soundSeconds ?? MAX_SOUND_SECONDS) : SHOWN_SECONDS;
  }

  private with(changes: Partial<AlertSettings>) {
    const next = { ...this, ...changes };
    return new AlertSettings(
      next.streamerId,
      next.kind,
      next.enabled,
      next.message,
      next.imageKey,
      next.soundKey,
      next.volume,
      next.soundSeconds
    );
  }
}
