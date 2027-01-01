import { pageValue } from '../lib/prompt';
import { drawFireball } from './lib/game-design';
import { clickMark, pointer, pressPoint } from './lib/pointer';
import { cross } from './lib/programming';
import { box, dot } from './lib/shapes';
import { clamp, INK, SUN, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import { marker, measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const EVERY = 13; // tenths of a second between two presses. No wait ends exactly on a press, so the icon is seen ready
export const PRESSES = Array.from({ length: 10 }, (_, i) => (i * EVERY) / 10); // seconds
export const END = 11.9; // seconds. The still, in the middle of a wait at every value
const SPAN = 12.5; // seconds on the strip
const FLIGHT = 8; // seconds a fireball needs to cross the figure
const FASTER = 3;

export const meta: DemoMeta = {
  alt: 'The coyote throws a fireball. The icon of the power fills up again, and a strip of time shows which presses work and which come too early.',
  replay: 'Replay',
};

/** The seconds at which a press works. The others come before the power is back. */
export const uses = (wait: number, on: boolean) =>
  PRESSES.filter((_, i) => !on || wait === 0 || i % Math.ceil((wait * 10) / EVERY) === 0);

/** Seconds until the power is back at second u. */
export function left(u: number, wait: number, on: boolean) {
  const last = uses(wait, on).filter((s) => s <= u).at(-1);
  return on && last !== undefined ? Math.max(0, last + wait - u) : 0;
}

export function cooldownText(wait: number, on: boolean) {
  const all = PRESSES.length, faster = `Shown ${FASTER} times faster.`;
  const spam = `all ${all} presses work, and nobody needs another power.`;
  if (!on) return `Without it, ${spam} ${faster}`;
  if (!wait) return `At 0 s there is no wait: ${spam} ${faster}`;
  return `Each use empties the icon, and it takes ${pageValue(wait, { unit: 's' })} to fill again. Only ${uses(wait, on).length} of ${all} presses work. ${faster}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1 / FASTER,
    length: () => END,
    rest: () => END,
    say: cooldownText,
    draw(pen, u, wait, on) {
      const { c, W, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px;
      const good = uses(wait, on).filter((s) => s <= u), rest = left(u, wait, on);

      // The coyote and the fireballs that are still in the air.
      const floor = small ? 112 : 156, k = small ? 1.4 : 1.8, hx = small ? 54 : 78;
      line([[0, floor], [W, floor]], INK, 2);
      hero(hx, floor, 0, 0, true, INK, 0, k);
      for (const s of good) {
        const way = (u - s) / FLIGHT;
        if (way < 1) drawFireball(c, hx + 66 * k + way * (W - hx - 66 * k), floor - 27 * k, small ? 8 : 10, { alpha: clamp((1 - way) * 8) });
      }

      // The icon of the power. The yellow part is the wait that is over: full means ready.
      const side = small ? 104 : 132, icon = { x: small ? 16 : 28, y: floor + 24 + unit, w: side, h: side };
      const cx = icon.x + side / 2, cy = icon.y + side / 2;
      box(pen, icon, '#fff', undefined, 0, 14);
      if (on && wait) {
        c.save();
        c.beginPath();
        c.roundRect(icon.x, icon.y, side, side, 14);
        c.clip();
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, side, -0.5 * Math.PI, (1.5 - (2 * rest) / wait) * Math.PI);
        c.closePath();
        c.fillStyle = SUN;
        c.fill();
        c.restore();
      }
      c.beginPath();
      c.roundRect(icon.x, icon.y, side, side, 14);
      c.strokeStyle = INK;
      c.lineWidth = rest ? 2.4 : 6;
      c.stroke();
      drawFireball(c, cx + side * 0.12, cy, side * 0.17, { alpha: rest ? 0.3 : 1 });
      label(rest ? `${Math.ceil(rest)} s left` : 'ready', icon.x, icon.y - 10, { size });
      const tip = pressPoint(icon);
      if (u - PRESSES.findLast((s) => s <= u)! < 0.45) clickMark(pen, icon);
      pointer(pen, tip.x, tip.y, [icon]);

      // Every press so far, over a strip that shows how full the icon was.
      const x0 = icon.x + side + (small ? 34 : 50), x = (s: number) => x0 + (s / SPAN) * (W - 20 - x0);
      const row = icon.y + side * 0.3, strip = row + (small ? 46 : 58), r = small ? 6 : 7;
      dot(pen, x0, icon.y - 10 - unit * 0.35, r, INK);
      label('works', x0 + r + 6, icon.y - 10, { size });
      if (on && wait) {
        const next = x0 + r + 6 + textWidth(pen, 'works', size) + unit * 1.3;
        cross(pen, next, icon.y - 10 - unit * 0.35, r * 0.75, 1.8);
        label('too early', next + r + 6, icon.y - 10, { size });
      }
      if (on && wait) good.forEach((s, i) => {
        const full = Math.min(u, s + wait), end = good[i + 1] ?? u, top = strip - (small ? 24 : 28) * ((full - s) / wait);
        c.beginPath();
        for (const [t, y] of [[s, strip], [full, top], [end, top], [end, strip]] as const) c.lineTo(x(t), y);
        c.fillStyle = SUN;
        c.fill();
      });
      line([[x0, strip], [W - 14, strip]], INK, 2);
      for (const s of PRESSES) {
        if (s > u) break;
        if (good.includes(s)) dot(pen, x(s), row, r, INK);
        else cross(pen, x(s), row, r * 0.75, 1.8);
      }
      marker(pen, x(u), strip);
      if (on && wait) {
        measure(pen, x0, x(wait), strip + 24);
        label(`wait ${pageValue(wait, { unit: 's' })}`, x0, strip + 38 + unit * 0.8, { size });
      }
    },
  });
