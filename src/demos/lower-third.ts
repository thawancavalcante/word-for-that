import { markedBox, type Box } from './lib/shapes';
import { glide, SUN, timeline } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame, measureDown, placed, talk, talker } from './lib/video';

const COMES = { from: 0.6, seconds: 0.5 }; // he is seen first, and then the bar slides in
const SECONDS = 2.4;
const NAME = 'Coyote', JOB = 'desert runner';

export const meta: DemoMeta = {
  alt: 'The coyote talks to the camera. A bar in the lowest third of the picture says the coyote’s name, Coyote, and its job, desert runner.',
  replay: 'Replay',
  toggle: 'Lower third',
};

/** The lowest of three equal parts of the picture. */
export const lowest = ({ x, y, w, h }: Box): Box => ({ x, y: y + (h * 2) / 3, w, h: h / 3 });

/** The place of the bar: in the lowest third, with the same space above and below. */
export function barIn(picture: Box, w: number, h: number): Box {
  const third = lowest(picture);
  return { x: picture.x + picture.w * 0.05, y: third.y + (third.h - h) / 2, w, h };
}

const lowerThirdText = (on: boolean) =>
  on
    ? 'The bar near the bottom gives the name and the job of the coyote. It does not cover the face.'
    : 'Without it, the coyote talks, but nothing on the screen says who it is.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => lowerThirdText(on),
    draw(pen, u, _, on, moving) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, beside = 26 + 40 * px;
      const w = Math.min(W - 24 - beside, (H - 24) * 1.5), h = w / 1.5, at = { x: (W - w - beside) / 2, y: (H - h) / 2, w, h };
      const big = Math.max(14, (h * 0.07) / px), tall = big * px, pad = tall * 0.6;
      const bar = barIn(at, Math.max(textWidth(pen, NAME, big), textWidth(pen, JOB, big)) + 2 * pad, tall * 2.7);
      frame(pen, at, () => {
        const k = h / 72; // drawn at his own size and then made bigger, so that his lines stay thin
        placed(pen, at.x, at.y, k, (big) => talker(big, { x: 0, y: 6, w: w / k, h: 72 }, { side: 0.5, near: 0 }, moving ? talk(u) : 0.8));
        if (!on) return;
        const come = glide(u, COMES.from, COMES.seconds);
        markedBox(pen, { ...bar, x: bar.x - (1 - come) * (bar.x + bar.w - at.x + 6) }, 4);
        if (come < 1) return; // no word is cut by the edge of the picture
        label(NAME, bar.x + pad, bar.y + tall * 1.12, { size: big });
        label(JOB, bar.x + pad, bar.y + tall * 2.24, { size: big });
      });
      if (!on) return;
      const third = lowest(at), mark = at.x + w + 16, [top, bottom] = [third.y, third.y + third.h];
      measureDown(pen, mark, top, bottom, SUN);
      label('lower', mark + 13, (top + bottom) / 2 - 3 * px, { size });
      label('third', mark + 13, (top + bottom) / 2 + 15 * px, { size });
    },
  });
