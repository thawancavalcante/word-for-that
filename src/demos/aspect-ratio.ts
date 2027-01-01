import { box, type Box } from './lib/shapes';
import { glide, INK, mix, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { desert, measureDown, view, type Camera } from './lib/video';

const START = 0.5, CHANGE = 1.2, LENGTH = START + CHANGE + 0.4; // seconds

export const meta: DemoMeta = {
  alt: 'The same scene in three shapes: wide, 16 by 9; square, 1 by 1; and tall, 9 by 16. The coyote is whole in each one.',
  replay: 'Replay',
  toggle: 'Aspect ratio',
};

interface Shape { name: string; across: number; up: number; long: number; camera: Camera }

/** The three shapes. `across` and `up` are the two numbers of the ratio. `long` is the longer side, in parts of the drawing. */
export const SHAPES: Shape[] = [
  { name: 'wide', across: 16, up: 9, long: 16, camera: { x: 37, y: -22, wide: 162 } },
  { name: 'square', across: 1, up: 1, long: 10, camera: { x: 6, y: -28, wide: 84 } },
  { name: 'phone', across: 9, up: 16, long: 16, camera: { x: 4, y: -36, wide: 66 } },
];

/** The width and the height of a shape, when its longer side is `long`. */
export const sides = ({ across, up }: Shape, long: number) => {
  const k = long / Math.max(across, up);
  return { w: across * k, h: up * k };
};

/** The picture inside a screen. At 0 it is the wide one, with bars above and below it. At 1 it fills the screen. */
export function pictureIn(screen: Box, camera: Camera, k: number): { at: Box; camera: Camera } {
  const wide = SHAPES[0]!, h = mix((screen.w * wide.up) / wide.across, screen.h, k);
  const between = (key: keyof Camera) => mix(wide.camera[key], camera[key], k);
  return { at: { ...screen, y: screen.y + (screen.h - h) / 2, h }, camera: { x: between('x'), y: between('y'), wide: between('wide') } };
}

const aspectText = (on: boolean) =>
  on
    ? 'The same scene fills three shapes. The first number is the width and the second is the height: 9:16 is tall, like a phone.'
    : 'Here the wide picture is used for every shape, so black bars fill most of the phone screen and the coyote looks tiny.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: (_, on) => aspectText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, text = size * px, room = 36, digits = text * 0.6;
      const part = Math.min((W - 24 - 3 * room - 4 * digits) / 35, (H - 40 - 2.3 * text) / 16);
      const used = 35 * part + 3 * room + 4 * digits, base = (H + 16 * part - 18 - 2.3 * text) / 2;
      let x = (W - used) / 2;
      for (const shape of SHAPES) {
        const { w, h } = sides(shape, shape.long * part), screen = { x, y: base - h, w, h };
        const { at, camera } = pictureIn(screen, shape.camera, on ? glide(u, START, CHANGE) : 0);
        box(pen, screen, INK, INK, 2, 6);
        view(pen, at, camera, desert);
        const color = on ? SUN : INK;
        measure(pen, x, x + w, base + 11, color, 2.4);
        measureDown(pen, x + w + 11, base - h, base, color, 2.4);
        label(`${shape.across}`, x + w / 2, base + 18 + text * 0.95, { size, align: 'center' });
        label(`${shape.up}`, x + w + 22, base - h / 2 + text * 0.35, { size });
        label(shape.name, x + w / 2, base + 18 + text * 2.15, { size, align: 'center' });
        x += w + room + `${shape.up}`.length * digits;
      }
    },
  });
