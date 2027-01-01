import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { pressText } from '../../src/demos/coyote-time';
import { keyOf, sentences, speak, spoken, translated, type Words } from '../../src/demos/lib/language';
import type { DemoModule } from '../../src/demos/lib/types';
import { pageValues } from '../../src/lib/prompt';
import { terms } from './content';
import { textsOf } from './figure-texts';

test('a text is looked up whole, then sentence by sentence, and a text that is not there stays in English', () => {
  const words = { 'The whole text. Shown slowly.': 'O texto todo.', 'Shown slowly.': 'Mostrado devagar.', Run: 'Corrida' };
  expect(translated('The whole text. Shown slowly.', words)).toBe('O texto todo.');
  expect(translated('Another text. Shown slowly.', words)).toBe('Another text. Mostrado devagar.');
  expect(translated('Run', words)).toBe('Corrida');
  for (const same of ['Nothing here, 1,200 ms.', 'Two  spaces. And\na new line. ', 'constructor', '']) expect(translated(same, words)).toBe(same);
  expect(translated('Run')).toBe('Run');
});

test('numbers come back in Portuguese form', () => {
  const words = { '# ms': '# ms', '# dB': '# dB', 'It takes # s.': 'Leva # s.', '#': '#', 'mp3 of # s': 'mp3 de # s' };
  expect(translated('1,200 ms', words)).toBe('1.200 ms');
  expect(translated('1,234,567.25 ms', words)).toBe('1.234.567,25 ms');
  expect(translated('It takes 0.3 s.', words)).toBe('Leva 0,3 s.');
  expect(translated('It takes 0.3\u00a0s.', words)).toBe('Leva 0,3 s.');
  expect(translated('−40 dB', words)).toBe('−40 dB');
  expect(translated('-40 dB', words)).toBe('−40 dB');
  expect(translated('−1', words)).toBe('−1');
  expect(translated('mp3 of 2 s', words)).toBe('mp3 de 2 s');
  expect(keyOf('From 3-5, 10 or 1,000.')).toBe('From #-#, # or #.');
});

test('numbers can change their order', () => {
  expect(translated('2 of the 4 enemies', { '# of the # enemies': 'dos #2 inimigos, #1' })).toBe('dos 4 inimigos, 2');
  expect(translated('2 of the 4 enemies', { '# of the # enemies': '# dos # inimigos' })).toBe('2 dos 4 inimigos');
});

test('only a canvas that got words speaks another language', () => {
  const context = () => { const c = { canvas: {} } as CanvasRenderingContext2D; return c; };
  const one = context(), other = context();
  speak(one.canvas, { wall: 'parede' });
  expect(spoken(one, 'wall')).toBe('parede');
  expect(spoken(other, 'wall')).toBe('wall');
});

const folder = 'src/content/pt-br/figures/';
const read = (name: string): Words => parse(readFileSync(`${folder}${name}.yaml`, 'utf8'));
const shared = read('shared');
const figures = globSync(`${folder}*.yaml`).map((path) => basename(path, '.yaml')).filter((name) => name !== 'shared').sort();
const termOf = (demo: string) => terms.find((t) => t.data.demo === demo);
const load = (demo: string): Promise<DemoModule> => import(`../../src/demos/${demo}.ts`);

/** What the coyote time figure says after a jump of the reader. */
function playTexts() {
  const late = [0, 0.4, 1, 25, 89.5, 250, 1200], windows = pageValues(termOf('coyote-time')!.data.control!).map((value) => parseFloat(value));
  return (['jump', 'miss'] as const).flatMap((type) => late.flatMap((ms) => windows.flatMap((win) => [true, false].map((on) => pressText({ type, late: ms }, win, on)))));
}

/** The keys a figure needs: of the whole text when it is there, otherwise of each sentence. */
const keysOf = (texts: Iterable<string>, words: Words) =>
  new Set([...texts].flatMap((text) => (Object.hasOwn(words, keyOf(text)) ? [keyOf(text)] : sentences(text).map(keyOf))));

test('every word of Game dev has the texts of its figure in Portuguese', () => {
  expect(figures).toEqual(terms.filter((t) => t.id.startsWith('game-dev/')).map((t) => t.data.demo).sort());
});

test('every text of a figure has a translation, and every translation is used', async () => {
  const missing: string[] = [], unused: string[] = [], sharedUsed = new Set<string>();
  for (const demo of figures) {
    const own = read(demo), words = { ...shared, ...own }, module = await load(demo), { alt, replay, toggle, hint } = module.meta;
    const { said, drawn, measured } = textsOf(module, termOf(demo)!.data.control);
    const texts = [alt, replay, toggle, hint].filter((text) => text !== undefined);
    const keys = keysOf([...texts, ...said, ...drawn, ...measured, ...(demo === 'coyote-time' ? playTexts() : [])], words);
    for (const key of keys) {
      if (!Object.hasOwn(words, key)) missing.push(`${demo}: add ${JSON.stringify(key)}`);
      if (!Object.hasOwn(own, key)) sharedUsed.add(key);
    }
    for (const key of Object.keys(own)) if (!keys.has(key)) unused.push(`${demo}: no text is ${JSON.stringify(key)}`);
  }
  for (const key of Object.keys(shared)) if (!sharedUsed.has(key)) unused.push(`shared: no figure uses ${JSON.stringify(key)}`);
  expect(missing).toEqual([]);
  expect(unused).toEqual([]);
}, 20_000);

test('each translation has the numbers of its key: all as #, or all as #1, #2...', () => {
  const wrong = (key: string, text: string) => {
    const count = key.match(/#/g)?.length ?? 0, marks = text.match(/#\d?/g) ?? [];
    const places = Array.from({ length: count }, (_, i) => `#${i + 1}`);
    return !text.trim() || marks.length !== count || !(marks.every((mark) => mark === '#') || [...marks].sort().join() === places.join());
  };
  expect(wrong('# of #', '# de #') || wrong('# of #', '#2, #1')).toBe(false);
  for (const text of ['', '#', '# de #1', '#1 de #1', '#1 de #3', '# # #']) expect(wrong('# of #', text), text).toBe(true);
  for (const name of ['shared', ...figures]) expect(Object.entries(read(name)).filter(([key, text]) => wrong(key, text)), name).toEqual([]);
});

test('a figure draws and measures its labels in Portuguese', async () => {
  for (const demo of ['coyote-time', 'delta-time', 'field-of-view', 'state-machine']) {
    const words = { ...shared, ...read(demo) }, module = await load(demo), { control } = termOf(demo)!.data;
    const english = textsOf(module, control), portuguese = textsOf(module, control, words);
    const all = (texts: Set<string>) => new Set([...texts].map((text) => translated(text, words)));
    expect(all(english.measured), demo).toEqual(portuguese.measured);
    // A label may be drawn only when it fits, so Portuguese can leave out one that English has.
    for (const text of portuguese.drawn) expect(all(english.drawn), demo).toContain(text);
    expect(portuguese.said, 'the page translates what a figure says').toEqual(english.said);
  }
}, 60_000); // four whole figures, twice
