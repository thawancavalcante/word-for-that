import { dot, ring, type Box } from './lib/shapes';
import { glide, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { scene } from './lib/visual-effects';

export const LENGTH = 2.6; // seconds

export const meta: DemoMeta = {
  alt: 'The coyote in front of hills, with the sun high on the right. Yellow rings lie over the picture in a line from the sun through the middle to the opposite corner, and a thin streak crosses the sun.',
  replay: 'Replay',
  toggle: 'Lens flare',
};

/** The rings: how far they lie past the middle, where 1 is as far as the sun on the other side, and their size as a part of the height. */
const RINGS = [[0.3, 0.04], [0.55, 0.085], [0.82, 0.05], [1.12, 0.12]] as const;

/** Where the sun is at u seconds. It moves from left to right. */
export const sunAt = (u: number, { x, y, w, h }: Box) => ({ x: x + w * mix(0.2, 0.8, glide(u, 0.2, LENGTH - 0.4)), y: y + h * 0.18 });

/** The rings lie on the line from the sun through the middle of the picture, on the other side. */
export function rings(sun: { x: number; y: number }, { x, y, w, h }: Box) {
  const mx = x + w / 2, my = y + h / 2;
  return RINGS.map(([k, size]) => ({ x: mx + k * (mx - sun.x), y: my + k * (my - sun.y), r: size * h }));
}

export function flareText(_: number, on: boolean) {
  const end = 'Shown much faster than real life.';
  if (!on) return `Without it, the sun looks like a paper circle, not like a strong light. ${end}`;
  return `The strong light makes a streak and rings on the picture. As the sun moves right, the rings slide left. ${end}`;
}

function flare(pen: Pen, sun: { x: number; y: number }, at: Box) {
  const { c } = pen, thin = at.h * 0.014;
  c.fillStyle = SUN;
  c.beginPath();
  c.moveTo(sun.x - at.w * 0.62, sun.y); c.lineTo(sun.x, sun.y - thin); c.lineTo(sun.x + at.w * 0.62, sun.y); c.lineTo(sun.x, sun.y + thin);
  c.fill();
  for (const { x, y, r } of rings(sun, at)) {
    dot(pen, x, y, r, 'rgb(255 198 41/.4)');
    ring(pen, x, y, r, SUN, 4);
  }
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: flareText,
    draw(pen, u, _, on) {
      const at = { x: 20, y: 20, w: pen.W - 40, h: pen.H - 40 }, sun = sunAt(u, at), r = at.h * 0.1;
      scene(pen, at, (draw, layer) => {
        if (layer !== 'sun') draw();
        else { dot(pen, sun.x, sun.y, r + 1, INK); dot(pen, sun.x, sun.y, r - 1, '#fff'); }
        if (on && layer === 'coyote') flare(pen, sun, at);
      });
    },
  });
