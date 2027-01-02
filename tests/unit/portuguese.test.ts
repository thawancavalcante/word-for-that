import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { textErrors } from '../../src/lib/check';
import { textHash } from '../../src/lib/from';
import { pageValue, pageValues, promptHtml } from '../../src/lib/prompt';
import { search, searchTerms } from '../../src/lib/search';
import { LONGEST, termData, termSnippet, topicSnippet } from '../../src/lib/snippet';
import { joinUnits } from '../../src/lib/text';
import { seeAlso } from '../../src/lib/topic';
import { checkTranslations, translatedTerm, translationSchema } from '../../src/lib/translation';
import { unitNotes } from '../../src/lib/units';
import { portuguese, rootPt } from '../../src/lib/words';
import { terms, termsPt, topics, topicsPt, topicTexts, translations } from './content';

const english = terms.find(({ id }) => id === 'game-dev/coyote-time')!;
const good = {
  from: textHash(english.data), definition: 'O pulo ainda vale.', says: ['Eu caio.', 'Ele cai.'], prompt: 'Adicione **coyote time** por **{value}**.', control: 'Coyote time',
  adjust: ['Peça 100 ms.'], watch: english.data.watch.map(() => ({ title: 'Um', text: 'Dois.' })), origin: 'De um desenho.',
  related: Object.fromEntries(english.data.related.map(({ name }) => [name, 'Um texto.'])),
};
const check = (change: object, id = english.id) => checkTranslations(topics, terms, topicTexts, [{ id, data: translationSchema.parse({ ...good, ...change }) }]);

test('the files in Portuguese fit the English ones', () => expect(checkTranslations(topics, terms, topicTexts, translations).errors).toEqual([]));
test('a good file has no errors and no warnings', () => expect(check({})).toEqual({ errors: [], warnings: [] }));
test.each([
  ['prompt: must have the English word in bold', { prompt: 'Adicione coyote time por **{value}**.' }],
  ['prompt: must contain {value}', { prompt: 'Adicione **coyote time**.' }],
  ['prompt: has bold marks', { prompt: 'Adicione **coyote time** por **{value}.' }],
  ['control: missing', { control: undefined }],
  ['adjust: missing', { adjust: undefined }],
  ['origin: missing', { origin: undefined }],
  ['watch: has 1', { watch: [{ title: 'Um', text: 'Dois.' }] }],
  ['says.1: contains "coyote time"', { says: ['Eu caio.', 'Quero o coyote-time.'] }],
  ['says.0: contains "tempo extra"', { aliases: ['tempo extra'], says: ['Quero tempo extra.', 'Ele cai.'] }],
  ['related: "Jump buffering" has no page in Portuguese', { related: { ...good.related, 'Jump buffering': undefined } }],
  ['related: "Toast" is not in', { related: { ...good.related, Toast: 'Um aviso.' } }],
  ['definition: "1200" needs a point: 1.200', { definition: 'Dura 1200 ms.' }],
])('the build stops with %s', (message, change) => {
  const data = { ...good, ...change, related: Object.fromEntries(Object.entries({ ...good.related, ...('related' in change ? change.related : {}) }).filter(([, text]) => text)) };
  expect(check(data).errors.join('\n')).toContain(`src/content/pt-br/terms/${english.id}.yaml: ${message}`);
});
test('a field that English does not have is an error', () => {
  const plain = terms.find(({ data }) => !data.control && !data.origin)!;
  expect(check({}, plain.id).errors.join('\n')).toMatch(/prompt: uses \{value\}[^]*control: is not in[^]*origin: is not in/);
});
test('a file without its English text, or with an older one, is only a warning', () => {
  for (const from of [undefined, '00000000']) expect(check({ from })).toEqual({ errors: [], warnings: [expect.stringContaining('coyote-time.yaml: from: old')] });
});
test('the mark of the English text changes with its texts, not with its sources or the numbers of its control', () => {
  const { data } = english, hash = textHash(data);
  expect(hash).toMatch(/^[0-9a-f]{8}$/);
  expect(textHash({ ...data, sources: [], demo: 'x', control: { ...data.control!, max: 900 } })).toBe(hash);
  expect(textHash({ ...data, definition: 'Other.' })).not.toBe(hash);
});

test.each(['Dura 1000 ms', 'de 1000 a 2.000 ms', 'Uns 0.3 s', 'Uns 1.5 vez', 'Uns 0.125 s', 'Até 1,200 ms'])('a number in the English form is an error: %s', (text) => expect(textErrors({ text }, 'pt-BR')).toHaveLength(1));
test.each(['1.000 ms', '0,3 s', '1,5 vez', 'um filme de 1960', '1920 x 1080 px', 'de 100 a 200 ms.'])('a number in the Portuguese form is fine: %s', (text) => expect(textErrors({ text }, 'pt-BR')).toEqual([]));

test('values, prompts and notes have Portuguese numbers', () => {
  expect([pageValue(1200, { unit: 'ms' }, 'pt-BR'), pageValue(0.3, { unit: 's' }, 'pt-BR'), pageValue(-40, { unit: 'dB' }, 'pt-BR'), pageValue(20, { unit: 'meters' }, 'pt-BR')]).toEqual(['1.200 ms', '0,3 s', '−40 dB', '20 metros']);
  expect(pageValues({ min: 0.5, max: 1.5, step: 0.5, unit: 's' }, 'pt-BR')).toEqual(['0,5 s', '1 s', '1,5 s']);
  expect(promptHtml('Por **{value}**.', { label: 'x', min: 0, max: 2000, step: 100, default: 1000, unit: 'ms' }, 'pt-BR')).toBe('Por <b data-prompt-value>1.000 ms</b>.');
  expect(unitNotes({ ...english.data, related: [] }, 'pt-BR')).toEqual(['1.000 ms são um segundo.']);
  expect(joinUnits('4 vezes, 1,5 vez e 20 metros')).toBe('4\u00a0vezes, 1,5\u00a0vez e 20\u00a0metros');
});

const all = searchTerms(termsPt);
const find = (query: string) => search(all, query, 4, portuguese);

test.each([
  'pula pular pulando pulou pulei pulo pulos', 'cai cair caiu caindo', 'bate bater batendo bateu', 'lento lenta lentos lentamente', 'inimigo inimigos inimiga',
  'botao botoes', 'imagem imagens', 'ataca ataque ataquei atacar', 'joga jogo joguei', 'jogador jogadora jogadores',
  'letra letrinha letrinhas', 'botao botaozinho', 'jogo joguinho', 'quadrado quadradinhos',
])('the ending of a Portuguese word does not matter: %s', (words) => expect(new Set(words.split(' ').map(rootPt)).size).toBe(1));
test('words that only look alike stay apart', () => {
  expect(rootPt('parede')).not.toBe(rootPt('parar'));
  expect(rootPt('caminho')).not.toBe(rootPt('cama'));
  expect(rootPt('linha')).toBe('linh');
});

// About two thousand searches: on a busy computer they need more than the usual 5 seconds.
test('every phrase in the Portuguese files finds its own word first, and so do the English names', { timeout: 30_000 }, () => {
  const wrong = termsPt.filter((t) => !t.foreign).flatMap(({ href, data: d, also = [] }) =>
    [d.name, ...d.aliases, ...also, ...d.says, ...d.search].filter((q) => find(q)[0]?.href !== href).map((q) => `${href}: ${q} -> ${find(q)[0]?.href}`));
  expect(wrong).toEqual([]);
});
test('accents do not matter, and a few words are enough', () => {
  expect(find('pulo injusto')[0]?.href).toBe('/pt-br/game-dev/coyote-time');
  expect(find('câmera')).toEqual(find('camera'));
});
test('a word without a translation is found by its name, and says that it is in English', () => {
  // Every word may have its translation, so one of them loses it here.
  const list = searchTerms(termsPt.map((t) => (t.id === 'ui/toast' ? { id: t.id, href: '/ui/toast', topic: t.topic, data: terms.find(({ id }) => id === t.id)!.data, foreign: true as const } : t)));
  expect(search(list, 'toast', 4, portuguese)[0]).toEqual({ name: 'Toast', topic: 'UI', definition: '', href: '/ui/toast', names: ['Toast'], phrases: [], foreign: true });
});

test('"See also" takes the text of the file for a word whose page is in English', () => {
  const pages = termsPt.filter((t) => !t.foreign);
  for (const page of pages) for (const { name, text } of seeAlso(termsPt, page)) {
    expect(text, `${page.id}: ${name}`).toBeTruthy();
    expect(terms.some(({ data }) => data.definition === text), `${page.id}: ${name}`).toBe(false);
  }
});
test('a translated word keeps what is not text', () => {
  const data = translatedTerm(english.data, translationSchema.parse({ ...good, control: 'Tempo' }));
  expect(data).toMatchObject({ name: 'Coyote time', demo: 'coyote-time', definition: good.definition, control: { ...english.data.control, label: 'Tempo' } });
  expect(data).not.toHaveProperty('from');
});

test('the texts for search engines are in Portuguese, are not too short, and fit', () => {
  const pages = termsPt.filter((t) => !t.foreign), topic = topicsPt.find(({ id }) => id === 'game-dev')!;
  const texts = [...pages.map(({ data }) => termSnippet(data, 'pt-BR')), topicSnippet(topic, pages.map(({ data }) => data.name), 'pt-BR')];
  expect(new Set(texts).size).toBe(texts.length);
  expect(texts.filter((text) => text.length < 70 || text.length > LONGEST)).toEqual([]);
  expect(JSON.stringify(termData(pages[0]!, 'pt-BR'))).toContain('"inLanguage":"pt-BR"');
});

// Written without seeing the site. 84% find their word: a change must not make it worse.
test('phrases of people who did not see the texts find the word among the first four', () => {
  const phrases = Object.entries(JSON.parse(readFileSync('tests/fixtures/phrases-pt.json', 'utf8')) as Record<string, string[]>).flatMap(([slug, list]) => list.map((phrase) => ({ slug, phrase })));
  const lost = phrases.filter(({ slug, phrase }) => !find(phrase).some((t) => t.href.endsWith(`/${slug}`)));
  expect(lost.length, JSON.stringify(lost, null, 1)).toBeLessThanOrEqual(phrases.length * 0.17);
});
