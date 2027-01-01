import { getCollection } from 'astro:content';
import { existsSync } from 'node:fs';
import { checkContent, checkFiles } from './check';
import { START, type Language } from './language';
import type { TermData, TopicData } from './schema';
import { checkTranslations, translatedTerm, translatedTopic } from './translation';
import type { DemoMeta } from '../demos/lib/types';
import type { Words } from '../demos/lib/language';

/** Where a page is, for the links to it. */
interface Place {
  href: string;
  foreign?: true; // its page is in English, and the site that shows the link is not
  other?: string; // the address of the same page in the other language
}
export interface Topic extends TopicData, Place {}
export interface Term extends Place {
  id: string;
  slug: string;
  topic: Topic;
  data: TermData;
  also?: string[]; // on a site in Portuguese: its names in English
}

export const demoMeta = Object.fromEntries(
  Object.entries(
    import.meta.glob<DemoMeta>('../demos/*.ts', { eager: true, import: 'meta' }),
  ).map(([path, meta]) => [path.replace(/^.*\/|\.ts$/g, ''), meta]),
);

let warned = false;

/**
 * Every topic in order and every term by name, as a site in this language shows them: what is not in Portuguese yet is there in English,
 * with the address of its English page. Stops the build when the files do not fit together, in any language.
 */
export async function loadSite(language: Language = 'en') {
  const sources = (await getCollection('topics')).map((t) => t.data).sort((a, b) => a.order - b.order);
  const files = await getCollection('terms');
  const translations = await getCollection('termsPt');
  const topicTexts = Object.fromEntries((await getCollection('topicsPt')).map(({ id, data }) => [id, data]));
  const checks = [checkContent(sources, files, Object.keys(demoMeta)), checkTranslations(sources, files, topicTexts, translations)];
  const errors = [...checks.flatMap((c) => c.errors), ...['src/content/terms', 'src/content/pt-br/terms'].filter((folder) => existsSync(folder)).flatMap(checkFiles)];
  if (errors.length) throw new Error(`Content problems:\n- ${errors.join('\n- ')}`);
  if (!warned) for (const w of checks.flatMap((c) => c.warnings)) console.warn(`[content] ${w}`);
  warned = true;

  const texts = new Map(translations.map(({ id, data }) => [id, data]));
  const start = START[language], otherStart = START[language === 'en' ? 'pt-BR' : 'en'];
  /** `id` is the address of a page without its language. */
  const place = (id: string, both: boolean): Place =>
    both ? { href: `${start}/${id}`, other: `${otherStart}/${id}` } : { href: `/${id}`, ...(language !== 'en' && { foreign: true }) };

  const topics: Topic[] = sources.map((topic) => ({
    ...(language === 'en' ? topic : translatedTopic(topic, topicTexts[topic.id]!)),
    ...place(topic.id, translations.some(({ id }) => id.startsWith(`${topic.id}/`))), // a topic has a page when one of its words has
  }));
  const terms: Term[] = files
    .map(({ id, data }) => {
      const [topic, slug] = id.split('/') as [string, string], text = texts.get(id);
      return {
        id, slug, ...place(id, !!text), topic: topics.find((t) => t.id === topic)!,
        ...(language === 'en' || !text ? { data } : { data: translatedTerm(data, text), also: data.aliases }),
      };
    })
    .sort((a, b) => a.data.name.localeCompare(b.data.name, 'en'));
  return { topics, terms };
}

/** What a figure needs to speak the language of the page. The figures are written in English. */
export async function figureWords(language: Language): Promise<(demo: string) => Words | undefined> {
  if (language === 'en') return () => undefined;
  const files = Object.fromEntries((await getCollection('figuresPt')).map(({ id, data }) => [id, data]));
  return (demo) => ({ ...files.shared, ...files[demo] });
}
