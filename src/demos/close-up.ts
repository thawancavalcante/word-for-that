import { pageValue } from '../lib/prompt';
import { GREY, glide, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { desert, measureDown, view, zoom, type Camera } from './lib/video';

export const FRAME = 16 / 9; // width of the picture for a height of 1
export const MOVE = 1.2; // seconds the camera takes
const HOLD = 0.4; // seconds before and after the move
export const FAR = 15; // without the effect: his face, in % of the height of the picture

/** His head in the scene, from the ears to the chin. */
export const HEAD = { x: 11, top: -46, chin: -21 };

/** The camera that makes his head `size` % as high as the picture. */
export const cameraFor = (size: number): Camera =>
  ({ x: HEAD.x, y: (HEAD.top + HEAD.chin) / 2, wide: ((HEAD.chin - HEAD.top) / (size / 100)) * FRAME });

/** The lowest point of the scene that is in the picture. The ground is at 0, and up is negative. */
export const lowest = (size: number) => { const { y, wide } = cameraFor(size); return y + wide / FRAME / 2; };

/** The size of his face at second u of the move. It starts from the other picture. */
export function sizeAt(u: number, size: number, on: boolean) {
  const k = glide(u, 0, MOVE);
  return on ? mix(FAR, size, k) : mix(size, FAR, k);
}

const percent = (size: number) => pageValue(Math.round(size), { unit: '%' });

export function closeUpText(size: number, on: boolean) {
  if (!on) return `Without it, the face is only ${percent(FAR)} as high as the picture. You can hardly see that the coyote is crying.`;
  const seen = lowest(size) > 0 ? 'You still see the whole coyote, so this is not a close-up yet.'
    : size < 65 ? 'You see the tear, but also a lot of the body.'
      : 'You see the face and the tear, and almost nothing else.';
  return `The face is ${percent(size)} as high as the picture. ${seen}`;
}

export const meta: DemoMeta = {
  alt: 'A picture that is almost filled by the face of the coyote, with a tear under its eye. A mark beside it shows how high the face is.',
  replay: 'Replay',
};

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => MOVE + 2 * HOLD,
    rest: () => MOVE + HOLD,
    say: closeUpText,
    draw(pen, u, value, on) {
      const { W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, beside = 30 + size * 2.7 * px; // the mark and its number
      const w = Math.min(W - 24 - beside, (H - 24) * FRAME), h = w / FRAME;
      const at = { x: (W - w - beside) / 2, y: (H - h) / 2, w, h };
      const now = sizeAt(u - HOLD, value, on), camera = cameraFor(now), k = zoom(at, camera);
      view(pen, at, camera, (scene) => {
        desert(scene);
        const { c } = scene; // the tear
        c.beginPath();
        c.moveTo(12, -29.4);
        c.quadraticCurveTo(14.4, -25.8, 12, -25.4);
        c.quadraticCurveTo(9.6, -25.8, 12, -29.4);
        c.closePath();
        c.fillStyle = '#fff';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2 / k;
        c.stroke();
      });
      const y = (height: number) => at.y + h / 2 + (height - camera.y) * k, x = at.x + w, mark = x + 18;
      const [top, chin] = [y(HEAD.top), y(HEAD.chin)], color = on ? SUN : GREY;
      if (top > at.y + 4) { // at 100% the edges of the picture are the same lines
        line([[at.x + w / 2 - 2 * k, top], [x - 4, top]], GREY, 1.6, [5, 7]);
        line([[at.x + w / 2 + 8 * k, chin], [x - 4, chin]], GREY, 1.6, [5, 7]);
      }
      measureDown(pen, mark, top, chin, color);
      label('face', mark + 13, at.y + h / 2 - 5 * px, { size });
      label(percent(now), mark + 13, at.y + h / 2 + 15 * px, { size });
    },
  });
