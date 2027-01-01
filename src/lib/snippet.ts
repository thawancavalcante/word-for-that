import { SITE_NAME, SITE_URL } from '../config';
import { pageAddress } from './address';
import type { TermData, TopicData } from './schema';

/** Google has no limit, but it cuts a long text to fit the screen. */
export const LONGEST = 160;

/** The text a search engine can show for a word: the definition, and as much as fits of what a person would say who does not know the word. */
export function termSnippet({ definition, says }: Pick<TermData, 'definition' | 'says'>) {
  let text = definition;
  for (const say of says) {
    const longer = `${text}${text === definition ? ' You might say:' : ''} “${say}”`;
    if (longer.length > LONGEST) break;
    text = longer;
  }
  return text;
}

/** The same for a topic, with as many of its words as fit. */
export function topicSnippet({ name, line }: Pick<TopicData, 'name' | 'line'>, words: string[]) {
  const start = `${name}: ${line[0]!.toLowerCase()}${line.slice(1)}. ${words.length} words explained: `;
  const shown: string[] = [];
  for (const word of words) {
    if (`${start}${[...shown, word].join(', ')} and more.`.length > LONGEST) break;
    shown.push(word);
  }
  return `${start}${shown.join(', ')}${shown.length < words.length ? ' and more' : ''}.`;
}

/** JSON inside a page. A text with </script> would end the script. */
export const asJson = (data: unknown) => JSON.stringify(data).replaceAll('<', '\\u003c');

const CONTEXT = { '@context': 'https://schema.org' };
const SET = { '@type': 'DefinedTermSet', '@id': `${SITE_URL}/#dictionary`, name: SITE_NAME, url: pageAddress('/') };

/** The way to the page, which Google can show in place of the address. */
const trail = (steps: [name: string, path: string][]) => ({
  ...CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: pageAddress(path) })),
});

/** What each page is, for search engines: https://schema.org/DefinedTerm */
export const homeData = () => [
  { ...CONTEXT, '@type': 'WebSite', name: SITE_NAME, url: pageAddress('/') },
  { ...CONTEXT, ...SET },
];
export const topicData = ({ id, name }: Pick<TopicData, 'id' | 'name'>) => [trail([[SITE_NAME, '/'], [name, `/${id}`]])];
export const termData = ({ href, data: t, topic }: { href: string; data: TermData; topic: TopicData }) => [
  {
    ...CONTEXT,
    '@type': 'DefinedTerm',
    name: t.name,
    ...(t.aliases.length > 0 && { alternateName: t.aliases }),
    description: t.definition,
    url: pageAddress(href),
    inDefinedTermSet: SET,
  },
  trail([[SITE_NAME, '/'], [topic.name, `/${topic.id}`], [t.name, href]]),
];
