import { languageDetector } from 'hono/language';

import { languages } from '@/shared/language';

/**
 * The language of the streamer. The site keeps it in the cookie `language`. OBS has no cookies of the site, so the
 * address for OBS carries it as `lang`.
 */
export const detectLanguage = languageDetector({
  caches: false,
  fallbackLanguage: languages[0],
  order: ['querystring', 'cookie'],
  supportedLanguages: [...languages]
});
