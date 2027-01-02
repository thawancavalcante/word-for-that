import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { search, searchTerms, type SearchTerm } from '../../src/lib/search';
import { root } from '../../src/lib/words';
import { terms, topics } from './content';

const entry = (name: string, definition: string, phrases: string[], aliases: string[] = []): SearchTerm => ({
  name, definition, phrases, topic: 'Test', href: `/${name}`, names: [name, ...aliases],
});
const sample = [
  entry('J-cut', 'You hear the next scene before you see it.', ['The scene change feels abrupt.']),
  entry('Jump cut', 'A cut inside the same shot that skips time.', ['Cut out the pauses when I talk.']),
  entry('Coyote time', 'A short window after walking off a ledge.', ['He falls when I press jump.'], ['grace period']),
];
const first = (query: string) => search(sample, query)[0]?.name;

test.each(['j cut', 'jcut', 'J-cut', 'J CUT', 'j-c'])('hyphens and spaces do not matter: %s', (q) => expect(first(q)).toBe('J-cut'));
test('finds by another name', () => expect(first('grace period')).toBe('Coyote time'));
test('finds by a phrase in other words', () => expect(first('my guy falls when I jump')).toBe('Coyote time'));
test('nothing in common gives nothing', () => expect(search(sample, 'purple elephants')).toEqual([]));
test('empty and filler words give nothing', () => {
  expect(search(sample, '  ')).toEqual([]);
  expect(search(sample, 'the of and')).toEqual([]);
});

test('a word only in a definition ranks below the same word in a phrase', () => {
  const list = [entry('Alpha', 'About a zebra.', []), entry('Beta', 'Something else.', ['I saw a zebra.'])];
  expect(search(list, 'zebra').map((t) => t.name)).toEqual(['Beta', 'Alpha']);
});
test('at most 4 results come back by default', () => {
  const list = ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => entry(name, 'A zebra.', []));
  expect(search(list, 'zebra')).toHaveLength(4);
});

const names = (list: SearchTerm[], query: string) => search(list, query).map((t) => t.name);

test.each([
  ['falls', 'falling'], ['stopped', 'stops'], ['slide', 'sliding'], ['quick', 'quicker'], ['easy', 'easily'], ['boxes', 'box'], ['flies', 'flying'], ['add', 'added'],
])('the ending of a word does not matter: %s, %s', (a, b) => expect(root(a)).toBe(root(b)));
test.each(['bus', 'glass', 'string', 'need', 'ui', 'used'])('a word that only looks like it has an ending stays: %s', (w) => expect(root(w)).toBe(w));

test.each(['inner', 'offer', 'died'])('at least 3 letters stay: %s', (w) => expect(root(w).length).toBeGreaterThan(2));
test('a word that few terms use says more than words that many use', () => {
  const common = ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => entry(name, 'Something.', ['The door opens.']));
  expect(names([...common, entry('Rare', 'Something.', ['The zebra sleeps.'])], 'door zebra')[0]).toBe('Rare');
});
test('the same words count more in a shorter phrase', () => {
  const list = [entry('Long', 'Something.', ['The zebra jumps over seven green chairs in our garden.']), entry('Short', 'Something.', ['The zebra jumps.'])];
  expect(names(list, 'zebra jumps high')).toEqual(['Short', 'Long']);
});
test('words found in different phrases of a term add up', () => {
  const list = [entry('One', 'Something.', ['A zebra.', 'A chair.']), entry('Both', 'Something.', ['A zebra.', 'A garden.']), entry('Other', 'Something.', ['A garden.'])];
  expect(names(list, 'zebra garden')[0]).toBe('Both');
});
test('an everyday word finds one with the same meaning, after the word itself', () => {
  const list = [entry('Fast', 'Something.', ['The zebra is faster.']), entry('Quick', 'Something.', ['The zebra is quick.'])];
  expect(names(list, 'quicker')).toEqual(['Quick', 'Fast']);
});
test('a half-typed word finds the words it starts, and a whole one does not', () => {
  const list = [entry('Alpha', 'Something.', ['A card.']), entry('Beta', 'Something.', ['A car.'])];
  expect(names(list, 'card')).toEqual(['Alpha']);
  expect(names(list, 'car')).toEqual(['Beta']);
  expect(names([list[0]!], 'car')).toEqual(['Alpha']);
});
test('a word with half an ending still finds its word', () => {
  expect(names([entry('Alpha', 'Something.', ['The zebra jumps.'])], 'jumpin')).toEqual(['Alpha']);
});
test.each(['moving', 'fading'])('from the third letter on there is always a result: %s', (word) => {
  const list = [entry('Alpha', 'Something.', ['The zebra moves.']), entry('Beta', 'Something.', ['The zebra fades.'])];
  for (let end = 3; end <= word.length; end++) expect(names(list, word.slice(0, end)), word.slice(0, end)).toHaveLength(1);
});
test('a short word does not find a longer one that only starts the same', () => {
  expect(names([entry('Alpha', 'Something.', ['A tin.'])], 'tinder')).toEqual([]);
});
test('filler words in a term are not found by a word with the same root', () => {
  expect(names([entry('Alpha', 'Something.', ['Move them.'])], 'theme')).toEqual([]);
});
test('a name of symbols only does not hide its term', () => {
  expect(names([entry('Alpha', 'Something.', ['A zebra.', '...'], ['&&'])], 'zebra')).toEqual(['Alpha']);
});
test('short forms like "can\'t" are filler words', () => {
  expect(names([entry('Alpha', 'Something.', ['I can’t have it.'])], 'can’t have')).toEqual([]);
});
test('the same text comes first, however many words another term shares', () => {
  const text = 'seven green chairs jump over my sleeping zebra';
  const other = entry('Seven green chairs', `${text} again.`, [`${text} again.`], ['sleeping zebra']);
  expect(names([other, entry('Same', 'Something.', [text])], text)[0]).toBe('Same');
});
test.each(['C++', 'EQ', 'API', 'UI'])('short names and symbols work: %s', (q) => {
  const list = [entry('Equal parts', 'An apiary and a uniform.', ['Cut it in equal parts.']), ...['C++', 'EQ', 'API', 'UI'].map((n) => entry(n, 'Something.', []))];
  expect(names(list, q)[0]).toBe(q);
  expect(names(list, q.toLowerCase())[0]).toBe(q);
});

// The same data the page gets.
const all = searchTerms(terms.map(({ id, data }) => ({ href: `/${id}`, topic: topics.find((t) => t.id === id.split('/')[0])!, data })));
const top = (q: string) => search(all, q)[0]?.href.slice(1);

test('the search gets the name, the aliases and every phrase of a term', () => {
  const data = { ...terms[0]!.data, name: 'Name', definition: 'Definition.', aliases: ['alias'], says: ['say'], search: ['other words'] };
  expect(searchTerms([{ href: '/a/b', topic: topics[0]!, data }])).toEqual([
    { name: 'Name', topic: topics[0]!.name, definition: 'Definition.', href: '/a/b', names: ['Name', 'alias'], phrases: ['say', 'other words'] },
  ]);
});

// About two thousand searches: on a busy computer they need more than the usual 5 seconds.
test('every phrase in the term files finds its own term first', { timeout: 30_000 }, () => {
  // From the files, not from `all`: a phrase the search never got must fail here.
  const wrong = terms.flatMap(({ id, data: d }) =>
    [d.name, ...d.aliases, ...d.says, ...d.search].filter((q) => top(q) !== id).map((q) => `${id}: ${q} -> ${top(q)}`));
  expect(wrong).toEqual([]);
});

// A measurement: one phrase per term, written by someone who saw only the names and the definitions. Nobody may tune the search,
// the term files or these minimums with it. So it prints ids only: never open the fixture to see why a term is missed.
test('held-out phrases find their term', () => {
  const phrases: Record<string, string> = JSON.parse(readFileSync('tests/fixtures/held-out-phrases.json', 'utf8'));
  expect(Object.keys(phrases).filter((id) => !terms.some((t) => t.id === id)), 'after a rename, change the name here too').toEqual([]); // a new term needs no phrase
  const places = Object.entries(phrases).map(([id, q]) => ({ id, place: search(all, q).findIndex((t) => t.href === `/${id}`) }));
  const missed = (limit: number) => places.filter(({ place }) => place < 0 || place >= limit).map(({ id }) => id);
  const [notFirst, notInThree] = [missed(1), missed(3)];
  const [first, three] = [places.length - notFirst.length, places.length - notInThree.length];
  process.stdout.write(`held-out phrases: first ${first} of ${places.length}, among the first three ${three}\nnot first: ${notFirst.join(', ')}\nnot among the first three: ${notInThree.join(', ')}\n`);
  // Fixed before the first run, for these 184 phrases.
  expect.soft(first).toBeGreaterThanOrEqual(120);
  expect.soft(three).toBeGreaterThanOrEqual(148);
});
