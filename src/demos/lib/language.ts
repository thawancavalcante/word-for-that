/** English text to the text in another language. Each number in a key is `#`. In the translation `#` are the same numbers in the same order, or `#1`, `#2`... when the order changes. */
export type Words = Record<string, string>;

const NUMBER = /(?<![\p{L}\d])[−-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/gu; // 1,200 · 0.3 · −40, but not the 3 of "mp3"
const SENTENCE = /\S.*?(?:[.!?](?=\s)|$)/gs;

/** "1,200" becomes "1.200", and "0.3" becomes "0,3". */
const localNumber = (number: string) => number.replace('-', '−').replace(/[.,]/g, (mark) => (mark === ',' ? '.' : ','));

/** The key of an English text in the files with translations. A space that does not break is a plain one there. */
export const keyOf = (text: string) => text.replace(NUMBER, '#').replaceAll('\u00a0', ' ');

/** The sentences of a text, which can have a translation of their own. */
export const sentences = (text: string) => text.match(SENTENCE) ?? [];

function found(text: string, words: Words) {
  const key = keyOf(text);
  if (!Object.hasOwn(words, key)) return;
  const numbers = text.match(NUMBER) ?? [];
  let next = 0;
  return words[key]!.replace(/#(\d?)/g, (mark, place) => {
    const number = numbers[place ? place - 1 : next++];
    return number === undefined ? mark : localNumber(number);
  });
}

/** English text to the language of `words`. A text that is not there comes back as it is. */
export function translated(text: string, words?: Words): string {
  if (!words) return text;
  return found(text, words) ?? text.replace(SENTENCE, (sentence) => found(sentence, words) ?? sentence);
}

const spokenOn = new WeakMap<HTMLCanvasElement, Words>();

/** The words that the figure on this canvas uses. */
export function speak(canvas: HTMLCanvasElement, words: Words): void {
  spokenOn.set(canvas, words);
}

/** What to draw on the canvas of this context: translated when speak() was called for it. */
export const spoken = (c: CanvasRenderingContext2D, text: string): string => translated(text, spokenOn.get(c.canvas));
