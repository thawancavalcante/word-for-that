import { pageValue } from '../lib/prompt';
import { clearOf, trail } from './lib/game-dev';
import { clamp, GREY, INK, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

// Lengths are in px of the page, like the control, so that the text is true at every width of the figure.
const SLOW = 2; // how many times slower than real life it plays
const GAP = 90;
const FOOT = 12; // his front foot is this far ahead of his middle
const NOSE = 29; // and his nose, at the biggest size of the figure
const LEAD = 40; // the run before the edge
const RUN = 100, FAST = 400, FALL = 900; // px per second, and per second again for the fall
const FALLING = 0.41; // seconds of the fall that the figure shows
const FAR = 160; // a longer dash goes far past the gap
const MAX = 200;

export const meta: DemoMeta = {
  alt: 'The coyote runs to a gap. With a dash the coyote crosses it in a fast straight line. Without it, or when the dash is too short, it falls in.',
  replay: 'Replay',
};

export const crosses = (px: number) => px + FOOT >= GAP;

/** Where he is, u seconds after the start: x from the edge of the gap, and how far he fell. */
export function place(u: number, px: number) {
  const t = u - LEAD / RUN, dashing = px / FAST;
  if (t < 0) return { x: t * RUN, drop: 0, state: 'run' };
  if (t < dashing) return { x: t * FAST, drop: 0, state: 'dash' };
  if (crosses(px)) return { x: px, drop: 0, state: 'land' };
  const s = Math.min(t - dashing, FALLING);
  return { x: Math.min(px + RUN * s, GAP - NOSE), drop: (FALL * s * s) / 2, state: 'fall' }; // the wall stops him
}

export const endAt = (px: number) => LEAD / RUN + px / FAST + (crosses(px) ? 0.02 : FALLING); // just after the landing, or in the fall

export function dashText(px: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(px, { unit: 'px' });
  if (!on) return `Without it, the coyote can only run, and it falls into the gap. ${slow}`;
  if (!crosses(px)) return `A dash of ${value} is too short: it ends before the other side, and the coyote falls. ${slow}`;
  if (px >= FAR) return `A dash of ${value} takes the coyote far past the gap. In a game, it could skip parts of the level. ${slow}`;
  return `A dash of ${value} takes the coyote across the gap. If it only runs, it falls along the gray line. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: (value, on) => endAt(on ? value : 0) + 0.1,
    rest: (value, on) => endAt(on ? value : 0),
    say: dashText,
    draw(pen, u, value, on) {
      const { W, H, px, line, label, hero } = pen;
      const far = on ? value : 0, now = Math.min(u, endAt(far)), k = Math.min(1.25, 1.2 * px);
      const y = H * 0.52, edge = (W - (MAX + NOSE) * px) / 2 + 16 * px;
      const x = (from: number) => edge + from * px;
      const path = (dash: number) => (t: number): [number, number] => {
        const p = place(t, dash);
        return [x(p.x), y + p.drop * px];
      };

      line([[0, y], [edge, y], [edge, H]], INK);
      line([[W, y], [x(GAP), y], [x(GAP), H]], INK);

      const [hx, hy] = path(far)(now);
      const start = LEAD / RUN, { x: at, state } = place(now, far);
      if (crosses(far)) {
        trail(pen, path(0), start, endAt(0), GREY, [2, 6]);
        label('run', x(RUN * FALLING + 7), y + 75 * px);
      } else trail(pen, path(far), start + far / FAST, clearOf(path(far), start + far / FAST, now, hx, hy, k), INK, [2, 6]);

      const done = clamp(at, 0, far); // how much of the dash is behind him
      if (done > 0) {
        const back = x(done) - (state === 'fall' ? 0 : 12 * k);
        for (const up of [10, 19, 28]) if (back > edge) line([[edge, y - up * k], [back, y - up * k]], SUN, 3);
        measure(pen, edge, x(done), y - 60 * k, SUN, 3);
        if (done === far) label(`dash ${pageValue(value, { unit: 'px' })}`, x(far / 2), y - 60 * k - 14 * px, { align: 'center' });
      }
      hero(hx, hy, state === 'run' ? 300 : 0, state === 'dash' ? -1 : 1, state === 'run' || state === 'land', INK, u, k);
    },
  });
