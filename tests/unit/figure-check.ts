import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parse } from 'yaml';
import { pressText } from '../../src/demos/coyote-time';
import { keyOf, sentences, type Words } from '../../src/demos/lib/language';
import type { DemoModule } from '../../src/demos/lib/types';
import { pageValues } from '../../src/lib/prompt';
import { terms } from './content';
import { textsOf } from './figure-texts';

const folder = 'src/content/pt-br/figures/';
export const read = (name: string): Words => parse(readFileSync(`${folder}${name}.yaml`, 'utf8'));
export const shared = read('shared');
/** The figures with texts in Portuguese. */
export const figures = globSync(`${folder}*.yaml`).map((path) => basename(path, '.yaml')).filter((name) => name !== 'shared').sort();
export const termOf = (demo: string) => terms.find((t) => t.data.demo === demo);
export const load = (demo: string): Promise<DemoModule> => import(`../../src/demos/${demo}.ts`);

/** What the coyote time figure says after a jump of the reader. */
function playTexts() {
  const late = [0, 0.4, 1, 25, 89.5, 250, 1200], windows = pageValues(termOf('coyote-time')!.data.control!).map((value) => parseFloat(value));
  return (['jump', 'miss'] as const).flatMap((type) => late.flatMap((ms) => windows.flatMap((win) => [true, false].map((on) => pressText({ type, late: ms }, win, on)))));
}

/** The keys a figure needs: of the whole text when it is there, otherwise of each sentence. */
const keysOf = (texts: Iterable<string>, words: Words) =>
  new Set([...texts].flatMap((text) => (Object.hasOwn(words, keyOf(text)) ? [keyOf(text)] : sentences(text).map(keyOf))));

/** What is missing and what nobody uses in the texts of the figures of a topic. */
export async function checkFigures(topic: string) {
  const problems: string[] = [];
  for (const demo of figures.filter((name) => termOf(name)?.id.startsWith(`${topic}/`))) {
    const own = read(demo), words = { ...shared, ...own }, module = await load(demo), { alt, replay, toggle, hint } = module.meta;
    const { said, drawn, measured } = textsOf(module, termOf(demo)!.data.control);
    const texts = [alt, replay, toggle, hint].filter((text) => text !== undefined);
    const keys = keysOf([...texts, ...said, ...drawn, ...measured, ...(demo === 'coyote-time' ? playTexts() : [])], words);
    for (const key of keys) if (!Object.hasOwn(words, key)) problems.push(`${demo}: add ${JSON.stringify(key)}`);
    for (const key of Object.keys(own)) if (!keys.has(key)) problems.push(`${demo}: no text is ${JSON.stringify(key)}`);
  }
  return problems;
}
