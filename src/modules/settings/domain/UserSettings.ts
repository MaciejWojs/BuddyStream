import { type Language } from '@/shared/language';

export type UserSettings = {
  /** Larger text in the chat. */
  chatLarge: boolean;
  /** The time next to each message. */
  chatTimes: boolean;
  /** `null` until the user chooses one. Then the browser decides. */
  language: Language | null;
  /** Whether to be told when somebody they follow starts a stream. */
  notifiesStreams: boolean;
};

export const defaultUserSettings: UserSettings = {
  chatLarge: false,
  chatTimes: true,
  language: null,
  notifiesStreams: true
};
