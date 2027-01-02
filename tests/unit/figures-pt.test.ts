import { readFileSync, globSync } from 'node:fs';
import { expect, test } from 'vitest';
import { keyOf, speak, spoken, translated } from '../../src/demos/lib/language';
import { terms, translations } from './content';
import { figures, load, read, shared, termOf } from './figure-check';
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

// tests/unit/figures-pt has a file for each topic, so that they run at the same time: whether every text is there.
test('every word in Portuguese has the texts of its figure, and every topic has its test', () => {
  const demos = terms.filter(({ id, data }) => data.demo && translations.some((t) => t.id === id)).map(({ data }) => data.demo);
  expect(figures).toEqual(demos.sort());
  const topics = new Set(translations.map(({ id }) => id.split('/')[0]));
  expect(globSync('tests/unit/figures-pt/*.test.ts').map((path) => path.replace(/^.*[\\/]|\.test\.ts$/g, '')).sort()).toEqual(expect.arrayContaining([...topics].sort()));
});
test('the shared texts are texts of a figure', () => {
  const code = globSync('src/demos/**/*.ts').map((path) => readFileSync(path, 'utf8')).join('\n');
  const pattern = (key: string) => new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('#', '(?:[\\d.,]+|\\$\\{[^}]+\\})'));
  expect(Object.keys(shared).filter((key) => !pattern(key).test(code) && !/^\+?#\s?\S*$/.test(key))).toEqual([]); // "# ms" comes from pageValue
});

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
