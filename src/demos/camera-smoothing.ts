import { pageValue } from '../lib/prompt';
import { clearOf, trail } from './lib/game-dev';
import { box, outline } from './lib/shapes';
import { hop, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

// Lengths are for the big drawing. The small one is the same picture, smaller.
const SPEED = 162; // he runs at one speed, per second
const EVERY = 0.65, AIR = 0.5, FIRST = 0.2; // seconds from jump to jump, in the air, and before the first one
const HIGH = 60;
const END = FIRST + 3 * EVERY + AIR / 2; // the top of the fourth jump
const HALF = 94; // of the picture that the camera takes
const NOSE = 29, TAIL = 30; // from his middle

export const meta: DemoMeta = {
  alt: 'The coyote runs and jumps over blocks. A frame shows what the camera sees. With camera smoothing the frame follows a little behind the coyote, on a calm path. Without it, the frame goes up and down with every jump.',
  replay: 'Replay',
  toggle: 'Camera smoothing',
};

/** How high he is at a moment. */
export function heroHeight(t: number) {
  const k = ((t - FIRST + 10 * EVERY) % EVERY) / AIR;
  return k < 1 ? HIGH * hop(k) : 0;
}

const STEPS = 480; // per second
const paths = new Map<number, number[]>(); // the heights of the camera, one list for each value: a figure asks for them many times

/** All the time, the camera closes a part of the distance to him. */
function heights(ms: number) {
  const part = 1 - Math.exp(-1000 / STEPS / ms), list: number[] = [];
  let height = 0;
  for (let i = -4 * STEPS; i <= Math.ceil(END * STEPS); i++) { // he was already running before the figure starts
    height += (heroHeight(i / STEPS) - height) * part;
    if (i >= 0) list.push(height);
  }
  return list;
}

/** Where the camera is at a moment: how far behind him, and how high. He runs at one speed, so it stays exactly `ms` behind. */
export function camera(t: number, ms: number) {
  if (!ms) return { behind: 0, height: heroHeight(t) };
  if (!paths.has(ms)) paths.set(ms, heights(ms));
  return { behind: (SPEED * ms) / 1000, height: paths.get(ms)![Math.round(t * STEPS)]! };
}

/** How much of him the camera still sees. */
export function sees(ms: number) {
  const { behind } = camera(0, ms);
  return behind + NOSE <= HALF ? 'all' : behind - TAIL < HALF ? 'part' : 'nothing';
}

export function cameraText(ms: number, on: boolean) {
  const value = pageValue(ms, { unit: 'ms' });
  if (!on) return 'Without it, the camera is stuck to the coyote: with every jump, the whole picture goes up and down.';
  if (!ms) return `At ${value}, the camera is stuck to the coyote: with every jump, the whole picture goes up and down.`;
  const start = `The camera is ${value} behind the coyote`;
  if (sees(ms) === 'all') return `${start}, and its path (yellow) is calmer than that of the coyote.`;
  return `${start}. That is too far: ${sees(ms) === 'part' ? 'the camera starts to lose it' : 'the camera no longer sees it'}.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END + 0.05,
    rest: () => END,
    say: cameraText,
    draw(pen, u, value, on) {
      const { W, H, label, ground, hero } = pen;
      const s = W / 640, k = 1.2 * s, y = H * 0.69, now = Math.min(u, END), ms = on ? value : 0;
      const x = (t: number) => (134 + SPEED * t) * s, middle = y - 22 * k;
      const his = (t: number): [number, number] => [x(t), middle - heroHeight(t) * s];
      const its = (t: number): [number, number] => {
        const { behind, height } = camera(t, ms);
        return [x(t) - behind * s, middle - height * s];
      };

      for (let i = 0; i < 4; i++) box(pen, { x: x(FIRST + i * EVERY + AIR / 2) - 12 * s, y: y - 26 * s, w: 24 * s, h: 26 * s }, LIGHT_GREY, INK);
      ground(y);
      const [hx, hy] = his(now), feet = hy + 22 * k, [cx, cy] = its(now);
      const until = (at: typeof his) => clearOf(at, 0, now, hx, feet, k);
      if (ms) trail(pen, his, 0, until(his), INK, [2, 6]);
      trail(pen, its, 0, until(its), ms ? SUN : INK);
      hero(hx, feet, 300, now < END ? 0 : -1, heroHeight(now) < 0.5, INK, u, k);

      const frame = { x: cx - HALF * s, y: cy - 100 * s, w: 2 * HALF * s, h: 200 * s };
      outline(pen, frame, INK, 3);
      label('camera', frame.x, frame.y - 10);
    },
  });
