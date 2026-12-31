import { type UserEvents } from '@/infrastructure/sse/UserEvents';
import { type UserEvent } from '@/shared/events/UserEvent';
import { type Language, languages } from '@/shared/language';

/** What the pages of a streamer in one language listen to. */
export const pagesOf = (streamerId: string, language: Language) => `${streamerId}:${language}`;

/** To every page that the streamer has in OBS, each in its own language. */
export function sendToPages(
  pages: Pick<UserEvents, 'send'>,
  streamerId: string,
  render: (language: Language) => UserEvent
) {
  for (const language of languages) {
    pages.send([pagesOf(streamerId, language)], render(language));
  }
}
