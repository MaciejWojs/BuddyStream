import { type AlertKind } from './AlertKind';

/** Replaced with the name of the user the alert is about. */
export const NICK = '{nick}';

export const defaultAlertMessages: Record<AlertKind, string> = {
  follow: `${NICK} obserwuje kanał`,
  moderator: `${NICK} dołącza do moderatorów`
};
