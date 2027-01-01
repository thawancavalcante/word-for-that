import { glide, GREY, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { desert, view, type Camera } from './lib/video';

export const FRAME = 16 / 9; // width of the picture for a height of 1
export const MOVE = 1.2; // seconds the camera takes
const HOLD = 0.4; // seconds before and after the move

/** His eye, in the scene. */
export const EYE = { x: 11, y: -31 };
const wide = -EYE.y * 3 * FRAME; // from his eye to the ground is a third of the height

/** His eye where two lines cross, the ground on the lower line, and the open space in front of him. */
export const CAMERA_ON: Camera = { x: EYE.x + wide / 6, y: EYE.y / 2, wide };
/** He is in the middle. */
export const CAMERA_OFF: Camera = { x: 0, y: -23, wide };

/** The camera at second u of the move: it starts from the other picture. */
export function cameraAt(u: number, on: boolean): Camera {
  const [from, to] = on ? [CAMERA_OFF, CAMERA_ON] : [CAMERA_ON, CAMERA_OFF], k = glide(u, 0, MOVE);
  return { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k), wide };
}

export const meta: DemoMeta = {
  alt: 'A picture of the coyote with two lines down and two lines across, in equal parts. Its eye is where two lines cross, with open space in front of it.',
  replay: 'Replay',
  toggle: 'Rule of thirds',
};

export const thirdsText = (on: boolean) =>
  on
    ? 'The eye of the coyote is where two lines cross, and the open space is in front, where it looks.'
    : 'Without it, the coyote is in the middle, between the lines. Half of the picture is behind it.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => MOVE + 2 * HOLD,
    rest: () => MOVE + HOLD,
    say: (_, on) => thirdsText(on),
    draw(pen, u, _, on) {
      const { c, W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, row = 14 + size * px; // the names of the parts, under the picture
      const h = Math.min(H - 24 - row, (W - 24) / FRAME), w = h * FRAME;
      const at = { x: (W - w) / 2, y: (H - h - row) / 2, w, h };
      view(pen, at, cameraAt(u - HOLD, on), desert);
      const color = on ? SUN : GREY, dash = on ? [] : [7, 8];
      c.globalCompositeOperation = 'darken'; // his eye and the ground stay black under the lines
      for (const n of [1, 2]) {
        const x = at.x + (w * n) / 3, y = at.y + (h * n) / 3;
        line([[x, at.y + 3], [x, at.y + h + row]], color, on ? 3.6 : 2, dash);
        line([[at.x + 3, y], [at.x + w - 3, y]], color, on ? 3.6 : 2, dash);
      }
      c.globalCompositeOperation = 'source-over';
      for (const n of [0, 1, 2]) label('1/3', at.x + (w * (n + 0.5)) / 3, at.y + h + 8 + size * px, { size, align: 'center' });
    },
  });
