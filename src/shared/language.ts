/** The languages of what the backend renders itself. The first one is the default. */
export const languages = ['en', 'pl'] as const;

export type Language = (typeof languages)[number];
