import { pageValue } from '../lib/prompt';
import { action, drawEventLines, eventLines, waitZone } from './lib/programming';
import { box } from './lib/shapes';
import { clamp, INK, timeline } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const KEYS = [0, 0.16, 0.3, 0.52, 0.66, 0.8]; // seconds
const LAST = KEYS[KEYS.length - 1]!;
const WORD = 'coyote';

const SLOW = 1.6; // how many times slower than real life it plays

export const meta: DemoMeta = {
  alt: 'Two timelines. Six keys are typed on the first. The second shows when searches are sent.',
  replay: 'Replay',
};

/** The pauses between the keys, in ms. */
export const PAUSES = KEYS.slice(1).map((k, i) => Math.round((k - KEYS[i]!) * 1000));

/** When searches are sent, in seconds. */
export function searches(ms: number, on: boolean): number[] {
  if (!on) return KEYS;
  const wait = ms / 1000;
  return KEYS.filter((k, i) => i === KEYS.length - 1 || KEYS[i + 1]! - k > wait).map((k) => k + wait);
}

export function searchText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`;
  if (!on) return `Without it, every key runs a search: 6 in total. ${slow}`;
  const n = searches(ms, on).length;
  if (n === 1) return `One search, sent ${pageValue(ms, { unit: 'ms' })} after typing stops. ${slow}`;
  const longer = PAUSES.filter((pause) => pause > ms).length;
  const which = longer === PAUSES.length ? 'every pause is' : longer === 1 ? 'one pause is' : `${longer} pauses are`;
  return `${n} searches instead of one: ${which} longer than ${pageValue(ms, { unit: 'ms' })}. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => 1.9,
    rest: () => 1.9,
    say: searchText,
    draw(pen, u, ms, on) {
      const { px, small, label } = pen;
      const lines = eventLines(pen), { x, top, low } = lines;
      const end = LAST + ms / 1000;
      const now = clamp(u, 0, end);
      if (on && now > LAST) {
        waitZone(pen, lines, LAST, now);
        if (u >= end) {
          const middle = (top + low) / 2 + 5, wait = pageValue(ms, { unit: 'ms' });
          const zone = x(now) - x(LAST), wide = textWidth(pen, wait, 15), right = x(now) + 10 * px;
          const cut = right + wide > pen.W; // on a narrow phone, beside the zone of a long wait
          if (zone > 84 * px || (cut && zone > wide - 3 * px)) label(wait, (x(LAST) + x(now)) / 2, middle, { align: 'center' });
          else label(wait, Math.min(right, pen.W - wide), middle);
        }
      }
      drawEventLines(pen, lines, 'keys', 'searches');
      KEYS.forEach((s, i) => {
        if (s > u) return;
        const r = small ? 9 * px : 13;
        box(pen, { x: x(s) - r, y: top - r, w: r * 2, h: r * 2 }, '#fff', INK, 1.8, 5);
        label(WORD[i]!, x(s), top + 5, { size: small ? 13 : 15, align: 'center' });
      });
      for (const s of searches(ms, on)) {
        if (s <= u) action(pen, lines, s, on);
      }
    },
  });
