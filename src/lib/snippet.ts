import { SITE_NAME, SITE_URL } from '../config';
import { pageAddress } from './address';
import { homePath, START, type Language } from './language';
import type { TermData, TopicData } from './schema';
import { pageTexts } from './texts';

/** Google has no limit, but it cuts a long text to fit the screen. */
export const LONGEST = 160;

/** The text a search engine can show for a word: the definition, and as much as fits of what a person would say who does not know the word. */
export function termSnippet({ definition, says }: Pick<TermData, 'definition' | 'says'>, language: Language = 'en') {
  let text = definition;
  for (const say of says) {
    const longer = `${text}${text === definition ? ` ${pageTexts[language].snippetSays}` : ''} “${say}”`;
    if (longer.length > LONGEST) break;
    text = longer;
  }
  return text;
}

/** The same for a topic, with as many of its words as fit. */
export function topicSnippet({ name, line }: Pick<TopicData, 'name' | 'line'>, words: string[], language: Language = 'en') {
  const { snippetWords, snippetMore } = pageTexts[language];
  const start = `${name}: ${line[0]!.toLowerCase()}${line.slice(1)}. ${snippetWords(words.length)} `;
  const shown: string[] = [];
  for (const word of words) {
    if (`${start}${[...shown, word].join(', ')} ${snippetMore}.`.length > LONGEST) break;
    shown.push(word);
  }
  return `${start}${shown.join(', ')}${shown.length < words.length ? ` ${snippetMore}` : ''}.`;
}

/** JSON inside a page. A text with </script> would end the script. */
export const asJson = (data: unknown) => JSON.stringify(data).replaceAll('<', '\\u003c');

const CONTEXT = { '@context': 'https://schema.org' };
/** English pages say their language in `lang` only. */
const spoken = (language: Language) => (language === 'en' ? {} : { inLanguage: language });
const dictionary = (language: Language) => ({ '@type': 'DefinedTermSet', '@id': `${SITE_URL}${homePath(language)}#dictionary`, name: SITE_NAME, url: pageAddress(homePath(language)), ...spoken(language) });

/** The way to the page, which Google can show in place of the address. */
const trail = (steps: [name: string, path: string][]) => ({
  ...CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: pageAddress(path) })),
});

/** What each page is, for search engines: https://schema.org/DefinedTerm */
export const homeData = (language: Language = 'en') => [
  { ...CONTEXT, '@type': 'WebSite', name: pageTexts[language].homeTitle, url: pageAddress(homePath(language)), ...spoken(language) },
  { ...CONTEXT, ...dictionary(language) },
];
export const topicData = ({ id, name }: Pick<TopicData, 'id' | 'name'>, language: Language = 'en') => [trail([[SITE_NAME, homePath(language)], [name, `${START[language]}/${id}`]])];
export const termData = ({ href, data: t, topic }: { href: string; data: TermData; topic: TopicData }, language: Language = 'en') => [
  {
    ...CONTEXT,
    '@type': 'DefinedTerm',
    name: t.name,
    ...(t.aliases.length > 0 && { alternateName: t.aliases }),
    description: t.definition,
    url: pageAddress(href),
    inDefinedTermSet: dictionary(language),
  },
  trail([[SITE_NAME, homePath(language)], [topic.name, `${START[language]}/${topic.id}`], [t.name, href]]),
];
