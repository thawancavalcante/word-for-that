import { readdirSync } from 'node:fs';
import type { Language } from './language';
import type { TermData, TopicData } from './schema';
import { plain } from './text';
import { findTerm } from './topic';

export interface TermFile {
  id: string; // "game-dev/coyote-time"
  data: TermData;
  foreign?: true; // on a site in Portuguese: its page is the English one
  also?: string[]; // on a site in Portuguese: its names in English
}

/** Files that would be left out without a word, because only .yaml files are read. Names that start with a dot, such as .DS_Store, are ignored. */
export function checkFiles(folder: string) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((f) => !f.isDirectory() && !f.name.startsWith('.') && !f.name.endsWith('.yaml'))
    .map((f) => `${`${f.parentPath}/${f.name}`.replaceAll('\\', '/')}: the name must end in .yaml, or the file is not read`);
}

/**
 * A number of 1000 or more without its comma, before a unit or in a range that ends in one: "from 1000 to 2,000 ms".
 * The unit keeps years out: "1960 film", "the 1990s". Sizes and fractions are fine too: "1920 x 1080 px", "1/1000 s".
 */
const NO_COMMA = /(?<![\d.,/]|\d ?[x×] ?)\d{4,}(?:\.\d+)?(?=(?:(?: to | ?[-–] ?)[\d.,]+)?(?: ?(?:ms|px|dB)\b| ?%| s\b))/;
/** The same in Portuguese, where the point and the comma change places: "de 1000 a 2.000 ms". */
const NO_POINT = /(?<![\d.,/]|\d ?[x×] ?)\d{4,}(?:,\d+)?(?=(?:(?: a | ?[-–] ?)[\d.,]+)?(?: ?(?:ms|px|dB|metros|vezes)\b| ?%| s\b))/;
/** A point that is not before three digits, "1.5", or that comes after a zero, "0.125". */
const POINT = /(?<![\d.,])(?:0\.\d+|\d+\.(?!\d{3}(?!\d))\d+)/;
/** A number of 1000 or more as English writes it: "1,200". */
const ENGLISH = /(?<![\d.,])[1-9]\d{0,2}(?:,\d{3})+(?![\d,])/;

const numberErrors: Record<Language, (text: string) => string[]> = {
  en(text) {
    const number = text.match(NO_COMMA)?.[0];
    return number ? [`"${number}" needs a comma: ${Number(number).toLocaleString('en-US')}`] : [];
  },
  'pt-BR'(text) {
    const number = text.match(NO_POINT)?.[0], decimal = text.match(POINT)?.[0], english = text.match(ENGLISH)?.[0];
    return [
      ...(number ? [`"${number}" needs a point: ${Number(number.replace(',', '.')).toLocaleString('pt-BR')}`] : []),
      ...(decimal ? [`"${decimal}" needs a comma: ${decimal.replace('.', ',')}`] : []),
      ...(english ? [`"${english}" needs a point: ${english.replaceAll(',', '.')}`] : []),
    ];
  },
};

/** Texts use American spelling. "Greyboxing" is a name that people use. */
const GREY = /\bgrey\b/i;
/** Left out: code and links are not ours to change, and `search` holds what people type. */
const AS_WRITTEN = ['code', 'sources', 'search'];

/** What is wrong inside the texts of the data, with the path of each field. */
export function textErrors(data: unknown, language: Language = 'en', path: string[] = []): string[] {
  if (typeof data === 'string') {
    const errors = data.includes('\u00a0') ? ['has a non-breaking space (U+00A0). Type a normal space: the page keeps a number and its unit together'] : [];
    if (!AS_WRITTEN.includes(path[0]!)) errors.push(...numberErrors[language](data.replaceAll('**', '')));
    const grey = language === 'en' && !AS_WRITTEN.includes(path[0]!) && data.match(GREY)?.[0];
    if (grey) errors.push(`write "gray", not "${grey}"`);
    return errors.map((e) => `${path.join('.')}: ${e}`);
  }
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data).flatMap(([key, x]) => textErrors(x, language, [...path, key]));
}

/** Bold marks that are never closed. */
export const boldErrors = (prompt: string) => ((prompt.match(/\*\*/g)?.length ?? 0) % 2 ? ['has bold marks (two asterisks) that are never closed'] : []);

/** Rules that need more than one file. Each message names the file and the field. */
export function checkContent(topics: TopicData[], terms: TermFile[], demos: string[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const topic of topics) {
    const { id, first, sections } = topic;
    errors.push(...textErrors(topic).map((e) => `src/content/topics.yaml: ${id}: ${e}`));
    const names = sections.flatMap((s) => s.terms);
    const listed = names.map(plain);
    for (const name of names.filter((n, i) => listed.indexOf(plain(n)) < i)) errors.push(`src/content/topics.yaml: ${id}: sections: "${name}" is listed twice`);
    for (const name of first.filter((n) => !listed.includes(plain(n)))) errors.push(`src/content/topics.yaml: ${id}: first: "${name}" is in no section`);
    const headings = sections.map((s) => plain(s.name)); // each one is also the address of its section
    for (const { name } of sections.filter((_, i) => headings.indexOf(headings[i]!) < i)) errors.push(`src/content/topics.yaml: ${id}: sections: two sections are called "${name}"`);
    if (headings.includes('more')) errors.push(`src/content/topics.yaml: ${id}: sections: "More" is taken, the page uses it for the terms that are in no section`);
  }
  const seen = new Map<string, string>();
  for (const { id, data } of terms) {
    const file = `src/content/terms/${id}.yaml`;
    const [topic, slug, ...rest] = id.split('/');
    if (!slug || rest.length || !/^[a-z0-9-]+$/.test(slug)) {
      errors.push(`${file}: the path must be <topic>/<slug>.yaml, with a slug in lower case letters, numbers and hyphens`);
      continue;
    }
    if (!topics.some((t) => t.id === topic)) {
      errors.push(`${file}: the folder "${topic}" is not a topic. Topics: ${topics.map((t) => t.id).join(', ')}`);
    }
    if (data.demo && !demos.includes(data.demo)) {
      errors.push(`${file}: demo: "${data.demo}" does not exist. Demos: ${demos.join(', ')}`);
    }
    errors.push(...textErrors(data).map((e) => `${file}: ${e}`));
    const key = `${topic}/${plain(data.name)}`;
    if (seen.has(key)) errors.push(`${file}: name: "${data.name}" is already used by ${seen.get(key)}`);
    seen.set(key, file);
    const sections = topics.find((t) => t.id === topic)?.sections;
    if (sections && !sections.some((s) => s.terms.some((name) => plain(name) === plain(data.name)))) {
      warnings.push(`${file}: name: "${data.name}" is in no section of src/content/topics.yaml, so it shows under "More"`);
    }
    for (const [i, { name, text }] of data.related.entries()) {
      const at = `${file}: related.${i}`, page = findTerm(terms, name, topic);
      if (!page && !text) errors.push(`${at}.text: missing, and "${name}" has no page to take a definition from`);
      if (!page && text) warnings.push(`${at}.name: "${name}" has no page, so it shows without a link. Check the spelling if it should have one`);
      if (page && text) warnings.push(`${at}.text: not shown, because "${name}" has a page with its own definition`);
    }
    if (!data.adjust) warnings.push(`${file}: adjust: missing, so "To change it later" is hidden`);
  }
  return { errors, warnings };
}
