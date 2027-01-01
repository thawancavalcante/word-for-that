import { z } from 'astro/zod';
import { boldErrors, textErrors, type TermFile } from './check';
import { textHash } from './from';
import { line, plainLine, type TermData, type TopicData } from './schema';
import { pageTexts } from './texts';
import { plain } from './text';
import { findTerm } from './topic';

/** The texts of a word in Portuguese. Everything else comes from the English file. */
export const translationSchema = z.strictObject({
  from: z.coerce.string().optional(), // see textHash
  aliases: z.array(plainLine).default([]),
  definition: plainLine,
  says: z.array(plainLine).min(2).max(5),
  search: z.array(plainLine).default([]),
  prompt: line,
  code: z.strictObject({ without: line, with: line }).optional(), // only the comments are in Portuguese
  control: plainLine.optional(), // the label of the slider
  adjust: z.array(plainLine).min(1).max(2).optional(),
  watch: z.array(z.strictObject({ title: plainLine, text: plainLine })).min(1),
  origin: plainLine.optional(),
  related: z.record(z.string(), plainLine).default({}), // a text for each related word without a page in Portuguese
});
export const topicTranslationSchema = z.strictObject({ name: plainLine, line: plainLine, sections: z.record(z.string(), plainLine).default({}) });

export type Translation = z.infer<typeof translationSchema>;
export type TopicTranslation = z.infer<typeof topicTranslationSchema>;
export interface TranslationFile { id: string; data: Translation }

/** The word in Portuguese, in the shape of an English one. */
export const translatedTerm = (english: TermData, { from, control, related, ...texts }: Translation): TermData => ({
  ...english,
  ...texts,
  control: english.control && { ...english.control, label: control ?? english.control.label },
  related: english.related.map(({ name }) => ({ name, text: related[name] })),
});
export const translatedTopic = (english: TopicData, { name, line, sections }: TopicTranslation): TopicData => ({
  ...english, name, line, sections: english.sections.map((s) => ({ ...s, name: sections[s.name] ?? s.name })),
});

const FILE = 'src/content/pt-br';
/** An example of code without what its comments say. */
const bare = (code: string) => code.split('\n').map((l) => l.replace(/\/\/.*/, '//').trimEnd()).join('\n').trim();
const topicOf = (id: string) => id.split('/')[0]!;

/** What does not fit between the English files and the Portuguese ones. Each message names the file and the field. */
export function checkTranslations(topics: TopicData[], terms: TermFile[], topicTexts: Record<string, TopicTranslation>, files: TranslationFile[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const written = new Set(files.map(({ id }) => id));

  for (const id of Object.keys(topicTexts).filter((id) => !topics.some((t) => t.id === id))) errors.push(`${FILE}/topics.yaml: ${id}: is not a topic of src/content/topics.yaml`);
  for (const { id, sections } of topics) {
    const at = `${FILE}/topics.yaml: ${id}`, texts = topicTexts[id];
    if (!texts) { errors.push(`${at}: missing`); continue; }
    errors.push(...textErrors(texts, 'pt-BR').map((e) => `${at}: ${e}`));
    const names = sections.map((s) => s.name);
    for (const name of Object.keys(texts.sections).filter((n) => !names.includes(n))) errors.push(`${at}: sections: "${name}" is no section of src/content/topics.yaml`);
    if (!files.some((f) => topicOf(f.id) === id)) continue; // no page in Portuguese, so nobody sees its sections
    for (const name of names.filter((n) => !texts.sections[n])) errors.push(`${at}: sections: "${name}" is missing`);
    const headings = [...Object.values(texts.sections), pageTexts['pt-BR'].more].map(plain); // each one is also the address of its section
    for (const name of headings.filter((h, i) => headings.indexOf(h) < i)) errors.push(`${at}: sections: two sections are called "${name}"`);
  }

  for (const { id, data: t } of files) {
    const file = `${FILE}/terms/${id}.yaml`, source = `src/content/terms/${id}.yaml`;
    const english = terms.find((x) => x.id === id)?.data;
    if (!english) { errors.push(`${file}: there is no English file ${source}`); continue; }
    const error = (field: string, message: string) => errors.push(`${file}: ${field}: ${message}`);

    errors.push(...textErrors(t, 'pt-BR').map((e) => `${file}: ${e}`), ...boldErrors(t.prompt).map((e) => `${file}: prompt: ${e}`));
    const bold = [...t.prompt.matchAll(/\*\*([\s\S]+?)\*\*/g)].map((m) => ` ${plain(m[1]!)}`);
    if (!bold.some((b) => b.includes(` ${plain(english.name)}`))) error('prompt', `must have the English word in bold: **${english.name.toLowerCase()}**`);
    const [has, needs] = [t.prompt, english.prompt].map((p) => p.includes('{value}'));
    if (needs && !has) error('prompt', 'must contain {value}, as the English one does');
    if (has && !needs) error('prompt', 'uses {value}, and the English one does not');

    for (const field of ['code', 'control', 'adjust', 'origin'] as const) {
      if (english[field] && !t[field]) error(field, `missing, and ${source} has it`);
      if (!english[field] && t[field]) error(field, `is not in ${source}`);
    }
    for (const side of ['without', 'with'] as const) {
      if (english.code && t.code && bare(t.code[side]) !== bare(english.code[side])) error(`code.${side}`, `only the comments can differ from ${source}`);
    }
    if (t.watch.length !== english.watch.length) error('watch', `has ${t.watch.length}, and ${source} has ${english.watch.length}`);

    const names = [english.name, ...english.aliases, ...t.aliases].map(plain).filter(Boolean);
    t.says.forEach((say, i) => {
      const used = names.find((n) => ` ${plain(say)}`.includes(` ${n}`));
      if (used) error(`says.${i}`, `contains "${used}", the word the reader does not know yet`);
    });

    for (const { name } of english.related) {
      const page = findTerm(terms, name, topicOf(id));
      const here = page && written.has(page.id);
      if (!here && !t.related[name]) error('related', `"${name}" has no page in Portuguese, so it needs a text here`);
      if (here && t.related[name]) warnings.push(`${file}: related: the text of "${name}" is not shown, because its page has its own definition`);
    }
    for (const name of Object.keys(t.related).filter((n) => !english.related.some((r) => r.name === n))) error('related', `"${name}" is not in ${source}`);

    if (t.from !== textHash(english)) warnings.push(`${file}: from: old, ${t.from ? `${source} has changed since` : 'it does not say which English text it was made from'}. Check it, then run npm run translations -- --stamp ${file}`);
  }
  return { errors, warnings };
}
