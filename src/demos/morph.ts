import { arrow } from './lib/arrow';
import { ring } from './lib/shapes';
import { glide, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 4; // how many times slower than real life it plays
const CHANGE = 0.3; // seconds from one shape to the other
const HOLD = 0.1; // seconds at the end before the play is over
export const STAGES = 5; // shapes in the row

type Point = [number, number];
// Each shape is two halves with four corners, in a square from 0 to 1. Corner number n of the first shape goes to corner number n of the second.
const PLAY: Point[][] = [[[0.08, 0], [0.54, 0.25], [0.54, 0.75], [0.08, 1]], [[0.54, 0.25], [1, 0.5], [1, 0.5], [0.54, 0.75]]];
const PAUSE: Point[][] = [[[0.08, 0], [0.38, 0], [0.38, 1], [0.08, 1]], [[0.62, 0], [0.92, 0], [0.92, 1], [0.62, 1]]];

export const meta: DemoMeta = {
  alt: 'A play mark turns into a pause mark. A row below shows the shapes on the way: the play mark, three yellow shapes that are a little of both, and the pause mark.',
  replay: 'Replay',
  toggle: 'Morph',
};

/** How much of the second shape there is, from 0 to 1, when a part t of the time has passed. */
export const changed = (t: number, on: boolean) => (on ? glide(t, 0, 1) : t < 0.5 ? 0 : 1);

/** The corners of the shape on its way. 0 is the play mark, 1 is the pause mark. */
export const shape = (k: number) => PLAY.map((half, h) => half.map(([x, y], i): Point => [mix(x, PAUSE[h]![i]![0], k), mix(y, PAUSE[h]![i]![1], k)]));

export const morphText = (on: boolean) =>
  on
    ? `The corners of the play mark move until they form the pause mark. Shown ${SLOW} times slower.`
    : 'Without it, the play mark is gone and the pause mark is there, with nothing between.';

function mark({ c }: Pen, x: number, y: number, size: number, k: number, color: string) {
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = size * 0.015; // closes the line where the two halves meet
  c.lineJoin = 'round';
  c.beginPath();
  for (const half of shape(k)) {
    half.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + (px - 0.5) * size, y + (py - 0.5) * size));
    c.closePath();
  }
  c.fill();
  c.stroke();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => CHANGE + HOLD,
    rest: () => CHANGE,
    say: (_, on) => morphText(on),
    draw(pen, u, _, on) {
      const { W, small, label, px } = pen;
      const t = Math.min(u / CHANGE, 1), middle = small ? 88 : 106, r = small ? 72 : 88;
      ring(pen, W / 2, middle, r, INK, 2.6);
      mark(pen, W / 2, middle, r * 0.92, changed(t, on), INK);

      const y = small ? 224 : 266, size = small ? 50 : 68, x0 = small ? 60 : 84, low = y + size / 2 + 22;
      for (let i = 0; i < STAGES; i++) {
        const part = i / (STAGES - 1), k = changed(part, on);
        if (t >= part) mark(pen, mix(x0, W - x0, part), y, size, k, k > 0 && k < 1 ? SUN : INK);
      }
      arrow(pen, [[x0 - size / 2, low], [W - x0 + size / 2, low]], INK);
      label('time', W - x0 + size / 2, low + 18 + 11 * px, { align: 'right' });
    },
  });
