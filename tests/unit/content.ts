import { globSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { termSchema, topicSchema } from '../../src/lib/schema';
import { topicTranslationSchema, translatedTerm, translatedTopic, translationSchema } from '../../src/lib/translation';

const root = 'src/content/terms/';
export const topics = (parse(readFileSync('src/content/topics.yaml', 'utf8')) as object[]).map((t, order) => topicSchema.parse({ ...t, order }));
export const terms = globSync(`${root}**/*.yaml`).map((path) => {
  const id = path.replaceAll('\\', '/').slice(root.length).replace(/\.yaml$/, '');
  return { id, data: termSchema.parse(parse(readFileSync(path, 'utf8'))) };
});

// Brazilian Portuguese: the files as they are, and the whole site as `loadSite('pt-BR')` gives it.
const rootPt = 'src/content/pt-br/terms/';
export const topicTexts = Object.fromEntries(Object.entries(parse(readFileSync('src/content/pt-br/topics.yaml', 'utf8'))).map(([id, t]) => [id, topicTranslationSchema.parse(t)]));
export const translations = globSync(`${rootPt}**/*.yaml`).map((path) => ({
  id: path.replaceAll('\\', '/').slice(rootPt.length).replace(/\.yaml$/, ''), data: translationSchema.parse(parse(readFileSync(path, 'utf8'))),
}));
export const topicsPt = topics.map((topic) => translatedTopic(topic, topicTexts[topic.id]!));
export const termsPt = terms.map(({ id, data }) => {
  const text = translations.find((t) => t.id === id)?.data, topic = topicsPt.find((t) => t.id === id.split('/')[0])!;
  return text ? { id, href: `/pt-br/${id}`, topic, data: translatedTerm(data, text), also: data.aliases } : { id, href: `/${id}`, topic, data, foreign: true as const };
});

/** What the browser tests of each term and each topic loop over: everything, or only the ids in ONLY, as in ONLY=ui,sound/reverb. */
const only = process.env.ONLY ? process.env.ONLY.split(',') : [];
const unknown = only.filter((id) => ![...topics, ...terms].some((x) => x.id === id));
if (unknown.length) throw new Error(`ONLY: no topic or term is called ${unknown.join(', ')}`);
const topicOf = (id: string) => id.split('/')[0]!;
export const chosenTerms = only.length ? terms.filter(({ id }) => only.includes(id) || only.includes(topicOf(id))) : terms;
export const chosenTopics = only.length ? topics.filter(({ id }) => only.map(topicOf).includes(id)) : topics;
