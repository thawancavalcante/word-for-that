import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { drawCoin, drawSword } from './lib/game-design';
import { INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const START = 10, NEW = 10, DAYS = 3; // coins at the start, new coins each day, and days
const ROW = 5, EACH = 0.05, WAIT = 0.4, PAUSE = 0.25; // coins side by side, seconds for one coin, before the first day, after each day
const DAY = 2 * NEW * EACH + PAUSE;

export const meta: DemoMeta = {
  alt: 'Four piles of coins, from the start to day 3. Each day new coins come in, and most of them leave the game under the ground. The piles grow slowly, and so does the price of a sword.',
  replay: 'Replay',
  toggle: 'Currency sink',
};

/** Coins that leave the game each day. */
export const taken = (value: number, on: boolean) => (on ? Math.round((NEW * value) / 100) : 0);
/** Coins in the game at the end of a day. Day 0 is the start. In this figure the sword costs as much. */
export const coins = (day: number, value: number, on: boolean) => START + day * (NEW - taken(value, on));

/** What the pile of a day has at second u: first the new coins come in, then some leave. */
export function pile(day: number, u: number, value: number, on: boolean) {
  if (!day) return { here: START, gone: 0, done: true };
  const s = u - WAIT - (day - 1) * DAY, out = taken(value, on), steps = Math.max(0, Math.floor(s / EACH + 1e-6));
  const gone = Math.min(out, Math.max(0, steps - NEW));
  return { here: s < 0 ? 0 : coins(day - 1, value, on) + Math.min(NEW, steps) - gone, gone, done: steps >= 2 * NEW };
}

export function sinkText(value: number, on: boolean) {
  const last = coins(DAYS, value, on), most = coins(DAYS, 0, false), out = taken(value, on);
  if (!out) return `${on ? `At ${pageValue(0, { unit: '%' })}` : 'Without it,'} all the new coins stay in the game. The more coins there are, the more a sword costs: from ${START} to ${last} in ${DAYS} days.`;
  const start = `Repairs take ${pageValue(value, { unit: '%' })} of new coins out of the game: ${out} of ${NEW} each day.`;
  if (last === START) return `${start} A sword still costs ${last}, but nobody can save.`;
  return `${start} Coins keep more value: on day ${DAYS} a sword costs ${last}, not ${most}.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => WAIT + DAYS * DAY + 0.3;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: sinkText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label } = pen;
      const size = small ? 13 : 14, unit = size * px, wide = W / (DAYS + 1), r = small ? 7.8 : 11.5, gap = r * 2 + 1.5;
      const names = unit * 1.25, low = names + 30, floor = H - low - gap * 2 - 8; // under the ground: the days, an arrow, the coins that left
      const x = (day: number) => (day + 0.5) * wide;
      const coin = (day: number, i: number, y: number, marked: boolean) => drawCoin(c, x(day) + ((i % ROW) - (ROW - 1) / 2) * gap, y, r, { marked });
      line([[0, floor], [W, floor]], INK);
      for (let day = 0; day <= DAYS; day++) {
        const { here, gone, done } = pile(day, u, value, on);
        for (let i = 0; i < here; i++) coin(day, i, floor - r - 2 - Math.floor(i / ROW) * gap, false);
        for (let i = 0; i < gone; i++) coin(day, i, floor + low + r + Math.floor(i / ROW) * gap, true);
        if (gone) arrow(pen, [[x(day), floor + names + 8], [x(day), floor + low - 5]], SUN, { width: 3 });
        label(day ? `day ${day}` : 'start', x(day), floor + names, { size, align: 'center' });
        if (!done) continue;
        // The price of the same sword stands on the pile.
        const top = floor - Math.ceil(here / ROW) * gap - 10, scale = small ? 1.1 : 1.4;
        drawSword(c, x(day) - 10 * scale, top - unit - 9 * scale, 0, 0, { scale });
        label(`costs ${here}`, x(day), top, { size, align: 'center' });
      }
      if (taken(value, on)) label('repairs:', x(0), floor + low + gap + unit * 0.3, { size, align: 'center' });
    },
  });
};
