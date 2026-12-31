import { type Language } from '@/shared/language';

type Texts = { blocked: (length: string) => string; moderator: string; removed: string; title: string };

export const chatOverlayTexts: Record<Language, Texts> = {
  en: {
    blocked: (length) => `blocked from the chat for ${length}`,
    moderator: 'is now a moderator',
    removed: 'Message deleted',
    title: 'Chat'
  },
  pl: {
    blocked: (length) => `blokada na czacie na ${length}`,
    moderator: 'dołącza do moderatorów',
    removed: 'Wiadomość została usunięta',
    title: 'Czat'
  }
};
