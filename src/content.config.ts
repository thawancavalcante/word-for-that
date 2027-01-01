import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { parse } from 'yaml';
import { termSchema, topicSchema } from './lib/schema';

const topics = defineCollection({
  loader: file('src/content/topics.yaml', {
    // Collections have no fixed order, so the position in the file is kept as a field.
    parser: (text) => (parse(text) as Record<string, unknown>[]).map((topic, order) => ({ ...topic, order })) as never,
  }),
  schema: topicSchema,
});

const terms = defineCollection({
  loader: glob({
    base: './src/content/terms',
    pattern: '**/*.yaml',
    generateId: ({ entry }) => entry.replaceAll('\\', '/').replace(/\.yaml$/, ''),
  }),
  schema: termSchema,
});

export const collections = { topics, terms };
