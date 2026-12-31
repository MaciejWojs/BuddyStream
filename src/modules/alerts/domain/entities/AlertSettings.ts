import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { languages } from '@/shared/language';

import { AlertKind } from '../AlertKind';
import { defaultMessages } from '../defaultMessages';
import { AlertMessage } from '../value-objects/AlertMessage';

const {
  default_volume_percent: DEFAULT_VOLUME,
  max_sound_seconds: MAX_SOUND_SECONDS,
  shown_seconds: SHOWN_SECONDS
} = APP_CONFIG.domain.limits.alerts;

// Being shown on the stream may be just what a banned user wants.
const enabledKinds: Record<AlertKind, boolean> = { ban: false, follow: true, moderator: true };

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
    const message = new AlertMessage(defaultMessages[kind][languages[0]]);
    return new AlertSettings(streamerId, kind, enabledKinds[kind], message, null, null, DEFAULT_VOLUME, null);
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
