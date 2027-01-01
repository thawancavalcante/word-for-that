import { arrow } from './lib/arrow';
import { box, ring, type Box } from './lib/shapes';
import { GREY, glide, INK, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { mountain } from './lib/video';

const SWEEP = 1; // seconds that the edge needs to cross the picture
const HOLD = 0.3; // seconds of the whole picture before the play is over
/** The three moments of the figure, as a part of the sweep. */
export const MOMENTS = [['start', 0.28], ['halfway', 0.5], ['end', 1]] as const;

export const meta: DemoMeta = {
  alt: 'The same picture at three moments. At the start only a strip on its left can be seen, up to a yellow edge. Halfway the edge cuts the coyote in two. At the end the whole picture is there.',
  replay: 'Replay',
  toggle: 'Reveal',
};

/** How much of the picture can be seen, from 0 to 1, when a part t of the time has passed. */
export const uncovered = (t: number, on: boolean) => (on ? glide(t, 0, 1) : t < 0.75 ? 0 : 1);

const revealText = (on: boolean) =>
  on
    ? `An edge moves from left to right and uncovers the picture in ${SWEEP} s. The picture itself stays still.`
    : 'Without it, there is nothing, and then the whole picture is suddenly there.';

function picture(pen: Pen, at: Box) {
  const { x, y, w, h } = at, floor = y + h * 0.88;
  box(pen, at, '#fff', INK, 2.6);
  ring(pen, x + w * 0.76, y + h * 0.15, w * 0.1, INK);
  mountain(pen, { x, y: y + h * 0.2, w, h: h * 0.45 });
  pen.line([[x, floor], [x + w, floor]], INK);
  pen.hero(x + w * 0.5, floor, 0, 0, true, INK, 0, w / 84);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SWEEP + HOLD,
    rest: () => SWEEP,
    say: (_, on) => revealText(on),
    draw(pen, u, _, on) {
      const { c, W, H, small, line, label, px } = pen;
      const gap = small ? 20 : 32, side = small ? 14 : 24, w = (W - side * 2 - gap * 2) / 3, y = 22, h = H - y - 26 - 15 * px;
      MOMENTS.forEach(([name, moment], i) => {
        const at = { x: side + i * (w + gap), y, w, h }, k = uncovered(Math.min(u / SWEEP, moment), on), edge = at.x + w * k;
        c.setLineDash([6, 6]); // the place that is kept for the picture
        box(pen, at, '#fff', GREY, 1.6);
        c.setLineDash([]);
        if (k) {
          c.save();
          c.beginPath();
          c.rect(at.x - 4, y - 4, w * k + (k < 1 ? 4 : 8), h + 8);
          c.clip();
          picture(pen, at);
          c.restore();
        }
        if (on && k < 1) {
          line([[edge, y - 10], [edge, y + h + 10]], SUN, 4);
          if (k <= 0.6) arrow(pen, [[edge + 10, y + h * 0.36], [edge + 10 + w * 0.3, y + h * 0.36]], SUN, { width: 4 });
        }
        label(name, at.x + w / 2, H - 10, { align: 'center' });
      });
    },
  });
