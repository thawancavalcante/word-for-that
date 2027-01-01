import { arrow } from './lib/arrow';
import { box, dot, type Box } from './lib/shapes';
import { blurred, clamp, glide, GREY, hop, INK, LIGHT_GREY, mix, SUN, timeline, ZONE, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame, placed } from './lib/video';

const HOLD = 0.6; // seconds with the focus on the flower
export const MOVE = 1.2; // seconds the focus takes
const JUMP = { from: HOLD + MOVE + 0.2, seconds: 0.6 }; // something happens at the far thing
const LENGTH = JUMP.from + JUMP.seconds + 0.3;

export const meta: DemoMeta = {
  alt: 'The same picture at the start and at the end of one shot. At the start the near flower is sharp and the coyote behind it is blurred. At the end the coyote is sharp and the flower is blurred. Below, from the side, an arrow goes from the flower to the coyote.',
  replay: 'Replay',
  toggle: 'Rack focus',
};

/** Where the focus is at second u: 0 is the flower, 1 is the coyote. */
export const focusAt = (u: number, on: boolean) => (on ? glide(u, HOLD, MOVE) : 0);

/** How blurred each one is, from 0 to 1. */
export const blurs = (focus: number) => ({ flower: focus, coyote: 1 - focus });

/** How high he jumps at second u, from 0 to 1. */
export function jumpAt(u: number) {
  return hop(clamp((u - JUMP.from) / JUMP.seconds));
}

const rackText = (on: boolean) =>
  on
    ? 'The focus moves from the flower to the coyote, and your eye goes with it. The camera stays still, and there is no cut.'
    : 'Without it, the focus stays on the flower. The coyote is blurred all the time, so you hardly notice it.';

/** A flower on ground at height 0, 54 high. `width` is the width of its lines. */
function flower({ c, line }: Pen, width: number) {
  line([[0, 0], [0, -34]], INK, 2.4);
  line([[0, -8], [9, -17], [11, -14], [0, -5]], INK);
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = width;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    c.beginPath();
    c.ellipse(Math.cos(a) * 8, -40 + Math.sin(a) * 8, 6.5, 4.5, a, 0, 7);
    c.fill();
    c.stroke();
  }
  dot({ c } as Pen, 0, -40, 4.5, INK);
}

/** He looks to the left, at the flower and the camera. */
function coyote({ c, hero }: Pen, jump: number) {
  c.save();
  c.scale(-1, 1);
  hero(0, -14 * jump, 0, -jump, !jump, INK);
  c.restore();
}

/** The camera from the side, on three legs. It looks to the right. */
function cameraBeside(pen: Pen) {
  for (const x of [-12, 0, 12]) pen.line([[0, -28], [x, 0]], INK);
  const at = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
  box(pen, at(12, -39, 9, 9), '#fff', INK, 1.4);
  box(pen, at(-15, -43, 27, 17), '#fff', INK, 1.4, 2);
}

export const create: DemoModule['create'] = (canvas, options) => {
  const papers = Array.from({ length: 4 }, () => document.createElement('canvas'));
  return timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: (_, on) => rackText(on),
    draw(pen, u, _, on, moving) {
      const { c, W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, gap = small ? 16 : 24, w = (W - 24 - gap) / 2, h = w * 0.6, names = 10 + h + 6 + size * px;
      const focus = focusAt(u, on), jump = jumpAt(u);
      const shots = [{ x: 12, focus: 0, jump: 0 }, { x: 12 + w + gap, focus, jump }].map((shot, i) => {
        const near = papers[2 * i]!, far = papers[2 * i + 1]!, k = h / 62, blur = blurs(shot.focus), most = w * 0.022;
        const at = { x: shot.x - 12, y: 0, w: w + 24, h: h + 20 }; // a little more than the picture, so that its edges are not pale
        const back = blurred(pen, far, at, blur.coyote * most, () => {
          line([[-W, 10 + h * 0.74], [2 * W, 10 + h * 0.74]], INK);
          placed(pen, shot.x + w * 0.7, 10 + h * 0.74, k * 0.72, (p) => coyote(p, shot.jump));
        });
        const front = blurred(pen, near, at, blur.flower * most, () => placed(pen, shot.x + w * 0.27, 10 + h * 1.12, k * 1.1, (p) => flower(p, 2.4 / (k * 1.1))));
        return { x: shot.x, layers: [back, front] };
      });
      for (const { x, layers } of shots) frame(pen, { x, y: 10, w, h }, () => layers.forEach((put) => put()));
      label('at the start', 12 + w / 2, names, { size, align: 'center' });
      label(moving ? 'now' : 'at the end', 12 + w * 1.5 + gap, names, { size, align: 'center' });

      // The same place from the side. The column is the distance that is sharp.
      const ground = H - 14, title = names + 14 + size * px, top = title + 9, k = (ground - top - 8) / 62;
      const from = W * 0.43, to = W * 0.84, x = mix(from, to, focus), half = 33 * k;
      const column = (mx: number): Box => ({ x: mx - half, y: top, w: 2 * half, h: ground - top });
      if (on && focus > 0.02) {
        const { x: a, y, w: wide, h: high } = column(from);
        line([[a, y + high], [a, y], [a + wide, y], [a + wide, y + high]], GREY, 1.6, [5, 6]);
      }
      c.fillStyle = on ? ZONE : LIGHT_GREY;
      c.fillRect(x - half, top, 2 * half, ground - top);
      line([[12, ground], [W - 12, ground]], INK);
      placed(pen, 12 + 24 * k, ground, k, cameraBeside);
      placed(pen, from, ground, k, (p) => flower(p, 2 / k));
      placed(pen, to, ground, k, (p) => coyote(p, jump));
      const start = from + half + 8, end = x - half - 8;
      if (end - start > 20) arrow(pen, [[start, ground - 30 * k], [end, ground - 30 * k]], SUN, { width: 3 });
      label('sharp', x, title, { size, align: 'center' });
      label('side view', 12, title, { size });
    },
  });
};
