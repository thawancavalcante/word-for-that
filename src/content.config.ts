import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { termSchema, topicSchema } from './lib/schema';
import { topicTranslationSchema, translationSchema } from './lib/translation';

const yamlFiles = (base: string) => glob({
  base,
  pattern: '**/*.yaml',
  generateId: ({ entry }) => entry.replaceAll('\\', '/').replace(/\.yaml$/, ''),
});

const topics = defineCollection({
  loader: file('src/content/topics.yaml', {
    // Collections have no fixed order, so the position in the file is kept as a field.
    parser: (text) => (parse(text) as Record<string, unknown>[]).map((topic, order) => ({ ...topic, order })) as never,
  }),
  schema: topicSchema,
});
const terms = defineCollection({ loader: yamlFiles('./src/content/terms'), schema: termSchema });

// Brazilian Portuguese: only the texts, by the id of the English file.
const topicsPt = defineCollection({ loader: file('src/content/pt-br/topics.yaml'), schema: topicTranslationSchema });
const termsPt = defineCollection({ loader: yamlFiles('./src/content/pt-br/terms'), schema: translationSchema });
const figuresPt = defineCollection({ loader: yamlFiles('./src/content/pt-br/figures'), schema: z.record(z.string(), z.string().min(1)) });

export const collections = { topics, terms, topicsPt, termsPt, figuresPt };
