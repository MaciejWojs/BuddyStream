import { type Language } from '@/shared/language';

import { AlertKind } from './AlertKind';
import { NICK } from './value-objects/AlertMessage';

export const defaultMessages: Record<AlertKind, Record<Language, string>> = {
  ban: { en: `${NICK} has been blocked from the chat`, pl: `${NICK} dostaje blokadę na czacie` },
  follow: { en: `${NICK} is now following`, pl: `${NICK} obserwuje kanał` },
  moderator: { en: `${NICK} is now a moderator`, pl: `${NICK} dołącza do moderatorów` }
};

/** Translates a message that the streamer has left as it was. Their own one stays the same in every language. */
export function translateMessage(kind: AlertKind, message: string, language: Language) {
  const defaults = defaultMessages[kind];
  return Object.values(defaults).includes(message) ? defaults[language] : message;
}
