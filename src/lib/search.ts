import type { TermFile } from './check';
import { plain } from './text';
import { english, type Grammar } from './words';

export interface SearchTerm {
  name: string;
  topic: string;
  definition: string;
  href: string;
  names: string[]; // name and aliases
  phrases: string[]; // says and search
  foreign?: true; // its page is in English, and the site is not
}

/** What the search reads from each term: the content of /search.json. */
export const searchTerms = (terms: (Omit<TermFile, 'id'> & { href: string; topic: { name: string } })[]): SearchTerm[] =>
  terms.map(({ data, topic, href, foreign, also = [] }) => ({
    name: data.name,
    topic: topic.name,
    definition: foreign ? '' : data.definition, // a word in another language is found by its name only
    href,
    names: foreign ? [data.name] : [...new Set([data.name, ...data.aliases, ...also])],
    phrases: foreign ? [] : [...data.says, ...data.search],
    ...(foreign && { foreign }),
  }));

const joined = (text: string) => plain(text).replaceAll(' ', '');
const roots = (text: string, { fillers, root }: Grammar) => new Set(plain(text).split(' ').filter((w) => w && !fillers.has(w)).map(root));

/** The words of every term, and how many terms use each word. */
function prepare(terms: SearchTerm[], grammar: Grammar) {
  const rootsOf = (text: string) => roots(text, grammar);
  const docs = terms.map((term) => {
    const names = term.names.map(rootsOf);
    const phrases = term.phrases.map(rootsOf);
    const about = rootsOf(term.definition);
    const all = new Set([...names, ...phrases, about].flatMap((words) => [...words]));
    return { term, names, phrases, about, all, joinedNames: term.names.map(joined), joinedPhrases: term.phrases.map(joined) };
  });
  const uses = new Map<string, number>();
  for (const { all } of docs) for (const word of all) uses.set(word, (uses.get(word) ?? 0) + 1);
  return { docs, uses };
}
/** Prepared once per list: a list that changes must be a new array. A list has one language. */
const cache = new WeakMap<SearchTerm[], ReturnType<typeof prepare>>();

/** Whether a word of the terms starts the typed one. After a root of 3 letters only a started ending counts: "mov" starts "movin", but "can" does not start "candle". */
const startsIt = (w: string, typed: string, half: RegExp) =>
  typed.startsWith(w) && (w.length > 3 || (w.length === 3 && half.test(typed.slice(3))));

/**
 * The words of the terms that a typed word finds: itself, and its equivalents, which count a little less.
 * A word that no term has finds the words it starts, because it may be half typed, and the words that start it.
 */
function matches(typed: string, uses: Map<string, number>, { equivalents, half }: Grammar) {
  const own = uses.has(typed) ? [typed]
    : typed.length > 2 ? [...uses.keys()].filter((w) => w.startsWith(typed) || startsIt(w, typed, half))
    : [];
  return new Map([...equivalents(typed).filter((w) => uses.has(w)).map((w) => [w, 0.8] as const), ...own.map((w) => [w, 1] as const)]);
}

export function search(terms: SearchTerm[], query: string, limit = 4, grammar = english): SearchTerm[] {
  const whole = joined(query);
  if (!whole) return [];
  if (!cache.has(terms)) cache.set(terms, prepare(terms, grammar));
  const { docs, uses } = cache.get(terms)!;
  const typed = [...roots(query, grammar)].map((word) => {
    const found = matches(word, uses, grammar);
    const users = docs.filter(({ all }) => [...found.keys()].some((w) => all.has(w))).length;
    // A word that few terms use says more than one that many use.
    return { found: [...found], weight: Math.log(1 + docs.length / Math.max(1, users)) };
  });

  /** How much of the query is in these words. `share` adds to it when the query covers most of a short text. */
  const score = (words: Set<string>, share = 0) => {
    let total = 0;
    let count = 0;
    for (const { found, weight } of typed) {
      const strength = Math.max(0, ...found.map(([w, s]) => (words.has(w) ? s : 0)));
      total += weight * strength;
      count += strength;
    }
    return total * (1 + (share * count) / (words.size || 1)); // a text of symbols or fillers has no words
  };
  const best = (texts: Set<string>[], share = 0) => Math.max(0, ...texts.map((words) => score(words, share)));

  return docs
    .map(({ term, names, phrases, about, all, joinedNames, joinedPhrases }) => ({
      term,
      // The same text comes before any score.
      exact:
        joinedNames.includes(whole) ? 3
        : joinedPhrases.includes(whole) ? 2
        : whole.length > 2 && joinedNames.some((n) => n.startsWith(whole)) ? 1
        : 0,
      score: best(names) + best(phrases, 1) + 0.5 * score(about) + 0.5 * score(all),
    }))
    .filter((r) => r.exact || r.score > 0)
    .sort((a, b) => b.exact - a.exact || b.score - a.score)
    .slice(0, limit)
    .map((r) => r.term);
}
