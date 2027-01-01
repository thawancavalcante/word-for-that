import { dot, ring, type Box } from './lib/shapes';
import { glide, mix, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';
import { DIM, NIGHT } from './lib/visual-effects';

export const LENGTH = 1.8; // seconds
const LIGHT = 'rgb(84 78 46)'; // one light is dim, and three together are almost as bright as a color can be

export const meta: DemoMeta = {
  alt: 'Three dim round lights overlap in the dark. Where two of them overlap it is brighter, and in the middle, where all three do, it is bright yellow.',
  replay: 'Replay',
  toggle: 'Additive blending',
};

/** Where the three lights are at u seconds. The lower two come from the sides. */
export function lights(u: number, { x, y, w, h }: Box) {
  const r = h * 0.29, near = r * 0.6, way = glide(u, 0.2, LENGTH - 0.5);
  const side = mix(w / 2 - r - 8, near * Math.cos(Math.PI / 6), way), mx = x + w / 2, my = y + h * 0.54;
  return { r, places: [{ x: mx, y: my - near }, { x: mx - side, y: my + near / 2 }, { x: mx + side, y: my + near / 2 }] };
}

export const blendText = (_: number, on: boolean) => (on
  ? 'Where lights overlap, their colors add up: two lights are brighter than one, and three are the brightest.'
  : 'Without it, each light only covers the one behind it, like paper, so it gets no brighter where they overlap.');

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: blendText,
    draw(pen, u, _, on) {
      const { c, W, H } = pen, at = { x: 20, y: 20, w: W - 40, h: H - 40 }, { r, places } = lights(u, at);
      frame(pen, at, () => {
        for (const { x, y } of places) {
          if (!on) dot(pen, x, y, r, NIGHT); // it covers what is behind it, so nothing adds up
          c.globalCompositeOperation = 'lighter';
          dot(pen, x, y, r, LIGHT);
          c.globalCompositeOperation = 'source-over';
          if (!on) ring(pen, x, y, r, DIM); // the next light covers it
        }
        if (on) for (const { x, y } of places) ring(pen, x, y, r, DIM);
      }, NIGHT);
    },
  });
