import { arrow } from './lib/arrow';
import { type Box } from './lib/shapes';
import { glide, INK, LIGHT_GREY, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { land, view } from './lib/video';

const START = 0.6, CHANGE = 1.2, LENGTH = START + CHANGE + 0.4; // seconds
const CAMERA = { x: 36, y: -26, wide: 150 }; // the same for the three pictures, so that he stays in his place

export const meta: DemoMeta = {
  alt: 'Two small pictures lead to a big one. The first is the coyote in front of a yellow wall, the second is an empty desert. In the big picture the yellow is gone and the coyote stands in the desert.',
  replay: 'Replay',
  toggle: 'Chroma key',
};

/** How much of the wall is still in the result at second u: 1 is all of it, 0 is nothing. */
export const wallLeft = (u: number, on: boolean) => (on ? 1 - glide(u, START, CHANGE) : 1);

const chromaText = (on: boolean) =>
  on
    ? 'The yellow of the wall is taken out, and the desert shows in its place. In real videos, the wall is often green.'
    : 'Without it, the wall stays behind the coyote in the result, and the desert is not used.';

/** The three pictures: two small ones on the left and the result on the right, each with a label of height `text` below it. */
export function pictures(W: number, H: number, text: number, small: boolean): Record<'filmed' | 'background' | 'result', Box> {
  const under = text + 8, gap = small ? 10 : 14, between = small ? 52 : 64;
  const h = (H - 20 - 2 * under - gap) / 2, w = h * 1.3, big = W - 24 - w - between, high = big / 1.3;
  return {
    filmed: { x: 12, y: 10, w, h },
    background: { x: 12, y: 10 + h + under + gap, w, h },
    result: { x: 12 + w + between, y: (H - high - under) / 2, w: big, h: high },
  };
}

/** The desert, a wall before it that can be partly gone, and the coyote in front. */
function scene(pen: Pen, wall: number, color: string, withHero: boolean) {
  const { c } = pen;
  c.fillStyle = LIGHT_GREY;
  c.fillRect(-400, 0, 800, 200);
  land(pen);
  c.globalAlpha = wall;
  c.fillStyle = color;
  c.fillRect(-400, -300, 800, 600);
  c.globalAlpha = 1;
  if (withHero) pen.hero(0, 0, 0, 0, true, INK);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: (_, on) => chromaText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, text = size * px, color = on ? SUN : LIGHT_GREY;
      const at = pictures(W, H, text, small), walls = { filmed: 1, background: 0, result: wallLeft(u, on) };
      for (const name of ['filmed', 'background', 'result'] as const) {
        const { x, y, w, h } = at[name];
        view(pen, at[name], CAMERA, (p) => scene(p, walls[name], color, name !== 'background'));
        label(name, x + w / 2, y + h + 4 + text, { size, align: 'center' });
      }
      // Both small pictures go into the big one. Without the effect, only the filmed one does.
      const from = at.filmed.x + at.filmed.w + 8, turn = from + 10, to = at.result.x - 8;
      const [first, second] = [at.filmed, at.background].map(({ y, h }) => y + h / 2) as [number, number], middle = (first + second) / 2;
      pen.line([[from, first], [turn, first], ...(on ? [[turn, second], [from, second]] : [[turn, middle]]) as [number, number][]], INK, 2.4);
      arrow(pen, [[turn, middle], [to, middle]], INK, { width: 2.4 });
    },
  });
