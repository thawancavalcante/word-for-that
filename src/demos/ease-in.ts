import { copies, speedCurve } from './lib/animation';
import { clamp, GREY, INK, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const DRIVE = 1.5; // seconds from the first to the last copy
const COPIES = 3; // few, so that the first ones do not cover each other
const HOLD = 0.2; // seconds the car stays at the end before the play is over

export const meta: DemoMeta = {
  alt: 'A car drives away. Copies at equal moments are close together at the start and far apart at the end. Below, a line of its speed goes up.',
  replay: 'Replay',
  toggle: 'Ease in',
};

/** How far the car is, from 0 to 1, when a part t of the time has passed. */
export const place = (t: number, on: boolean) => (on ? t ** 2 : t);

/** Until here it is slower than a car that keeps the same speed. */
export const slow = (t: number, on: boolean) => on && t < 0.5;

const easeInText = (on: boolean) =>
  `${on ? 'Slow at first, then faster and faster.' : 'Without it, the car is at full speed from the first moment.'} The time between copies is always the same.`;

/** A car w wide that stands on y and looks to the right. */
function car({ c }: Pen, x: number, y: number, w: number, color: string, width: number) {
  const k = w / 100;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.lineWidth = width / k;
  c.lineJoin = 'round';
  c.strokeStyle = color;
  c.fillStyle = '#fff';
  const paint = (path: string) => { const p = new Path2D(path); c.fill(p); c.stroke(p); };
  paint('M0 -10 V-24 Q0 -28 5 -28 H17 L29 -45 H60 L75 -28 L94 -25 Q100 -24 100 -18 V-10 Z');
  paint('M25 -28 L33 -39 H57 L67 -28 Z');
  for (const wheel of [23, 77]) paint(`M${wheel - 10} -10 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 Z`);
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => DRIVE + HOLD,
    rest: () => DRIVE,
    say: (_, on) => easeInText(on),
    draw(pen, u, _, on) {
      const { W, H, small, label } = pen;
      const t = clamp(u / DRIVE), x0 = 40, x1 = W - 40, y = small ? 144 : 184, w = small ? 46 : 66;
      copies(pen, y, t, (part) => x0 + place(part, on) * (x1 - x0 - w), (x, part, now) =>
        car(pen, x, y, w, slow(part, on) ? SUN : now ? INK : GREY, slow(part, on) ? 2.6 : now ? 2.4 : 1.6), COPIES);

      const top = y - w * 0.45 - 16;
      if (on) {
        label('slow', x0, top);
        if (!slow(t, on)) label('speeds up', x1, top, { align: 'right' });
      } else label('full speed at once', x0, top);
      speedCurve(pen, { x0, x1, y: H - 52, h: small ? 84 : 100 }, t, (part) => place(part, on), (part) => slow(part, on), COPIES);
    },
  });
