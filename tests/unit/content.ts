import { globSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { termSchema, topicSchema } from '../../src/lib/schema';

const root = 'src/content/terms/';
export const topics = (parse(readFileSync('src/content/topics.yaml', 'utf8')) as object[]).map((t, order) => topicSchema.parse({ ...t, order }));
export const terms = globSync(`${root}**/*.yaml`).map((path) => {
  const id = path.replaceAll('\\', '/').slice(root.length).replace(/\.yaml$/, '');
  return { id, data: termSchema.parse(parse(readFileSync(path, 'utf8'))) };
});

/** What the browser tests of each term and each topic loop over: everything, or only the ids in ONLY, as in ONLY=ui,sound/reverb. */
const only = process.env.ONLY ? process.env.ONLY.split(',') : [];
const unknown = only.filter((id) => ![...topics, ...terms].some((x) => x.id === id));
if (unknown.length) throw new Error(`ONLY: no topic or term is called ${unknown.join(', ')}`);
const topicOf = (id: string) => id.split('/')[0]!;
export const chosenTerms = only.length ? terms.filter(({ id }) => only.includes(id) || only.includes(topicOf(id))) : terms;
export const chosenTopics = only.length ? topics.filter(({ id }) => only.map(topicOf).includes(id)) : topics;
