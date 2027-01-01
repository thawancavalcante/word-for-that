import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, mix, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 3; // how many times slower than real life it plays
export const CARDS = 4;
export const MOVE = 300; // ms that each card moves
const HOLD = 150; // ms at the end before the play is over
const LONGEST = 240 * (CARDS - 1) + MOVE; // ms in the whole width of the chart, at the longest wait

export const meta: DemoMeta = {
  alt: 'Four cards slide into a list. Beside each card, a bar shows when it moves. Each bar starts a little later than the one above, like stairs.',
  replay: 'Replay',
};

/** The moment in ms at which a card starts to move. The first card is 0. */
export const startOf = (card: number, wait: number, on: boolean) => (on ? card * wait : 0);

/** The moment in ms at which every card is in its place. */
export const whole = (wait: number, on: boolean) => startOf(CARDS - 1, wait, on) + MOVE;

/** How far a card is, from 0 to 1. */
export const arrived = (ms: number, card: number, wait: number, on: boolean) => 1 - (1 - clamp((ms - startOf(card, wait, on)) / MOVE)) ** 2;

function staggerText(wait: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, time = pageValue(wait, { unit: 'ms' });
  if (!on) return `Without it, all the cards come in at the same moment, as one block. ${slow}`;
  return `Each card starts ${time} after the one before, while that one still moves.${wait > 200 ? ' The whole list feels slow.' : ''} ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: (wait, on) => (whole(wait, on) + HOLD) / 1000,
    rest: (wait, on) => whole(wait, on) / 1000,
    say: staggerText,
    draw(pen, u, wait, on) {
      const { W, small, line, label, px } = pen;
      const ms = Math.min(u * 1000, whole(wait, on));
      const left = small ? 26 : 46, w = small ? 134 : 200, h = small ? 40 : 52, top = small ? 66 : 76, row = h + (small ? 10 : 12);
      const x0 = left + w + (small ? 26 : 50), x1 = W - left, low = top + row * CARDS + 2;
      const at = (moment: number) => mix(x0, x1, moment / LONGEST);

      for (let i = 0; i < CARDS; i++) {
        const y = top + i * row, x = mix(-w - 4, left, arrived(ms, i, wait, on));
        box(pen, { x, y, w, h }, '#fff', INK, 2.2, 6);
        box(pen, { x: x + 8, y: y + 8, w: h - 16, h: h - 16 }, LIGHT_GREY, undefined, 0, 3);
        line([[x + h + 6, y + h * 0.36], [x + w - 16, y + h * 0.36]], INK, 3);
        line([[x + h + 6, y + h * 0.66], [x + w - 40, y + h * 0.66]], INK, 1.6);

        // When it waits and when it moves.
        const start = startOf(i, wait, on), bar = { y: y + h / 2 - 9, h: 18 };
        if (on && i && ms > start - wait) {
          const from = at(start - wait);
          box(pen, { ...bar, x: from, w: at(Math.min(ms, start)) - from }, SUN);
        }
        if (ms > start) box(pen, { ...bar, x: at(start), w: at(Math.min(ms, start + MOVE)) - at(start) }, LIGHT_GREY, INK);
      }
      if (on && ms >= wait) {
        const from = at(0), to = at(wait), y = top - 12;
        if (to - from > 18) measure(pen, from, to, y, SUN, 2.4);
        else { // too short for a line between the marks: two arrows point at the space from outside
          for (const x of [from, to]) line([[x, y - 7], [x, y + 7]], SUN, 1.8);
          arrow(pen, [[from - 22, y], [from - 5, y]], SUN, { width: 1.8 });
          arrow(pen, [[to + 22, y], [to + 5, y]], SUN, { width: 1.8 });
        }
      }
      label(on ? `${pageValue(wait, { unit: 'ms' })} apart` : 'all start together', x0, top - 30);
      arrow(pen, [[x0, low], [x1, low]], INK);
      label('each bar: a card moving', left, low + 20 + 11 * px);
      label('time', x1, low + 20 + 11 * px, { align: 'right' });
    },
  });
