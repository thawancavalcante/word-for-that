import { arrow } from './lib/arrow';
import { flag as drawFlag } from './lib/shapes';
import { clamp, GREY, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

// Lengths are for the big drawing. The small one is the same picture, smaller.
export const PLACES = { start: 84, flag: 336, edge: 478, wall: 580 };
const RUN = 260, FALL = 0.42, BACK = 0.6, STAND = 0.3; // speed per second, and seconds of the fall, of the way back, and there again
const DEEP = 78; // how far he falls
const EDGE_TIME = (PLACES.edge - PLACES.start) / RUN;
const END = EDGE_TIME + FALL + BACK + STAND;

export const meta: DemoMeta = {
  alt: 'The coyote runs past a flag and falls into a pit. With a checkpoint it starts again at the flag. Without one, it goes all the way back to the start.',
  replay: 'Replay',
  toggle: 'Checkpoint',
};

/** Where he is at a moment. After the fall he comes back at the last place that counts. */
export function run(t: number, on: boolean) {
  const fall = t - EDGE_TIME, back = fall - FALL;
  if (fall < 0) return { x: PLACES.start + RUN * t, drop: 0, state: 'run', back: 0 };
  const k = clamp(fall / FALL), pit = { x: PLACES.edge + 52 * Math.min(1, k * 1.6), drop: DEEP * k * k };
  if (back < BACK) return { ...pit, state: 'fall', back: clamp(back / BACK) };
  return { x: on ? PLACES.flag + 44 : PLACES.start, drop: 0, state: 'again', back: 1 };
}

const checkpointText = (on: boolean) => (on
  ? 'The coyote falls, and starts again at the checkpoint that it passed, not at the start.'
  : 'Without it, the coyote falls and has to run the whole way again from the start.');

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_value, on) => checkpointText(on),
    draw(pen, u, _value, on) {
      const { W, H, px, line, label, hero } = pen;
      const s = W / 640, k = 1.45 * s, y = H * 0.66, now = run(u, on), { start, flag, edge, wall } = PLACES;

      line([[0, y], [edge * s, y], [edge * s, H]], INK);
      line([[W, y], [wall * s, y], [wall * s, H]], INK);
      const low = y + 16 + 13 * px;
      line([[start * s, y], [start * s, y + 9]], INK, 3);
      label('start', start * s, low, { align: 'center' });

      if (on) { // the flag lights up when he passes it
        const reached = now.state !== 'run' || now.x > flag;
        drawFlag(pen, flag * s, y, 104 * s, 46 * s, reached ? SUN : '#fff');
        label('checkpoint', flag * s, low, { align: 'center' });
      }

      // The way back, from the pit to the place where he starts again, over everything.
      const pit = run(EDGE_TIME + FALL, on), to = run(END, on).x + (on ? 12 : 24), from = pit.x + 4;
      const over = (q: number): [number, number] => {
        const a = [from, -4], b = [mix(from, to, 0.5), on ? -250 : -330], d = [to, -86];
        return [0, 1].map((i) => ((1 - q) ** 2 * a[i]! + 2 * q * (1 - q) * b[i]! + q * q * d[i]!) * s + (i ? y : 0)) as [number, number];
      };
      if (now.back > 0.05) {
        const points = Array.from({ length: 31 }, (_, i) => over((i / 30) * now.back));
        arrow(pen, points, on ? SUN : INK, { width: 4, from: over(now.back * 0.85) });
      }
      const pose = (color: string, at: { x: number; drop: number }) => hero(at.x * s, y + at.drop * s, 0, 1, false, color, 0, k);
      if (now.back) pose(GREY, pit);
      else if (now.state === 'fall') pose(INK, now);
      if (now.state === 'run' || now.state === 'again') hero(now.x * s, y, now.state === 'run' ? 300 : 0, 0, true, INK, u, k);
    },
  });
