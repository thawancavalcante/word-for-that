/** Lower case, without accents, apostrophes or hyphens: "J-Cut" and "j cut" become the same text. */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Words that English always writes with a capital. */
const CAPITAL = ['Dutch'];

/**
 * Lower case for ordinary words. A word that is all capitals stays, and so do a word of CAPITAL and a single capital
 * before a hyphen: "Game feel" gives "game feel", "UI design", "Dutch angle" and "J-cut" stay.
 */
export const lowerWords = (text: string) => text.replace(/\S+/g, (word) => {
  if (CAPITAL.includes(word) || (word.length > 1 && word === word.toUpperCase())) return word;
  return /^\p{Lu}-/u.test(word) ? word[0] + word.slice(1).toLowerCase() : word.toLowerCase();
});

/** Puts a non-breaking space between a number and its unit (the units of `control.unit`, and m), "times", "vez", "vezes" or "metros", so a line never ends between them. */
export const joinUnits = (text: string) => text.replace(/(\d) (?=(?:ms|s|px|dB|m|meters|times|metros|vez|vezes)\b)/g, '$1\u00a0');

/** Keeps the words of a term's name that have a hyphen on one line: a word joiner after the hyphen takes no space and stops the break. */
export const joinName = (text: string, name: string) =>
  (name.match(/\S+-\S+/g) ?? []).reduce((all, word) => all.replace(new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (found) => found.replaceAll('-', '-\u2060')), text);

/** Width of each letter in a title: Franklin at weight 800 and letter-spacing -.025em, for a font size of 1. Measure them again if the font of h1 changes. */
const LETTERS: Record<string, number> = {
  a: 0.543, b: 0.588, c: 0.528, d: 0.588, e: 0.563, f: 0.386, g: 0.618, h: 0.576, i: 0.249, j: 0.25, k: 0.593, l: 0.25, m: 0.899,
  n: 0.575, o: 0.575, p: 0.588, q: 0.588, r: 0.416, s: 0.51, t: 0.423, u: 0.572, v: 0.558, w: 0.8, x: 0.582, y: 0.553, z: 0.507, '-': 0.355,
};
/** Width of the widest word of a title, for a font size of 1. A line can end after a hyphen, so its two sides count as two words. */
export const wordWidth = (title: string) =>
  Math.max(...title.normalize('NFC').split(/\s+|(?<=-)/).map((word) =>
    [...word].reduce((sum, letter) => sum + (LETTERS[letter.normalize('NFD')[0]!] ?? 0.76), 0.01))); // 0.76: capitals and digits. 0.01: space for rounding
