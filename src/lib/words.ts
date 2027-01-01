/** Words of almost every sentence, as `plain` writes them. The search ignores them. */
export const FILLERS = new Set(
  ('a an and are arent as at be been but by can cant could couldnt did didnt do does doesnt dont for from had has have he her him his how i if im in into is isnt it its ' +
  'just me my not of on or she so some than that thats the their them then there they theyre this to too up us was wasnt we were what when while will with wont you your youre').split(' '),
);

/** Everyday words with the same meaning, one group per item. General English only: never a group for one term or one phrase. */
const EQUIVALENTS = [
  'fast quick rapid', 'slow sluggish', 'sudden abrupt', 'constant steady', 'often frequent',
  'start begin', 'end finish', 'happen occur', 'hide disappear vanish', 'die died dying dead death',
  'small little tiny', 'big large huge', 'whole entire', 'empty blank', 'bright shiny',
  'difficult tough', 'easy simple', 'wrong incorrect', 'strange weird odd', 'boring dull', 'annoying irritating', 'scared afraid',
  'loud noisy', 'picture image photo', 'film movie', 'phone mobile',
  'fix repair', 'choose pick select', 'talk speak', 'jump leap', 'hit strike',
];

/** A word without its ending, so "falls" and "falling", "quick" and "quicker" are the same. It does not have to be a real word: "easy" and "easily" give "easi". */
export function root(word: string) {
  if (word.length < 4) return word;
  const one = word.replace(/(..)ies$/, '$1y').replace(/(ss|x|ch|sh)es$/, '$1').replace(/([^su])s$/, '$1');
  const cut = one.endsWith('eed') ? one : one.replace(/(ing|ed|er|est|ly)$/, '');
  // What is left needs a vowel and 3 letters: "string" is not "str" with an ending, nor "used" "us". "stopped" gives "stop", "added" gives "add".
  const base = cut.length > 2 && /[aeiouy]/.test(cut) ? cut.replace(/(..)([^aeiouls])\2$/, '$1$2') : one;
  return base.length < 4 ? base : base.replace(/e$/, '').replace(/y$/, 'i');
}

const groups = EQUIVALENTS.map((group) => group.split(' ').map(root));
/** The roots that mean the same as this one. */
export const equivalents = (of: string) => groups.filter((g) => g.includes(of)).flat().filter((r) => r !== of);
