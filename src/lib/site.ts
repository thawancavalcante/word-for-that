import { getCollection } from 'astro:content';
import { checkContent, checkFiles } from './check';
import type { TermData, TopicData } from './schema';
import type { DemoMeta } from '../demos/lib/types';

export interface Term {
  id: string;
  href: string;
  slug: string;
  topic: TopicData;
  data: TermData;
}

export const demoMeta = Object.fromEntries(
  Object.entries(
    import.meta.glob<DemoMeta>('../demos/*.ts', { eager: true, import: 'meta' }),
  ).map(([path, meta]) => [path.replace(/^.*\/|\.ts$/g, ''), meta]),
);

let warned = false;

/** Every topic in order and every term by name. Stops the build when the files do not fit together. */
export async function loadSite() {
  const topics = (await getCollection('topics')).map((t) => t.data).sort((a, b) => a.order - b.order);
  const files = await getCollection('terms');
  const { errors, warnings } = checkContent(topics, files, Object.keys(demoMeta));
  errors.push(...checkFiles('src/content/terms'));
  if (errors.length) throw new Error(`Content problems:\n- ${errors.join('\n- ')}`);
  if (!warned) for (const w of warnings) console.warn(`[content] ${w}`);
  warned = true;
  const terms: Term[] = files
    .map(({ id, data }) => {
      const [topic, slug] = id.split('/') as [string, string];
      return { id, slug, href: `/${id}`, topic: topics.find((t) => t.id === topic)!, data };
    })
    .sort((a, b) => a.data.name.localeCompare(b.data.name, 'en'));
  return { topics, terms };
}
