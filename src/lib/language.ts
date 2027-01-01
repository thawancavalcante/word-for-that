export type Language = 'en' | 'pt-BR';

/** What the address of every page in a language starts with. */
export const START: Record<Language, string> = { en: '', 'pt-BR': '/pt-br' };

/** The entry page of a language. */
export const homePath = (language: Language) => START[language] || '/';
