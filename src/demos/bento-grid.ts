import { arrow } from './lib/arrow';
import { drawHeart } from './lib/game-design';
import { box, dot, markedBox, ring, type Box } from './lib/shapes';
import { glide, GREY, INK, timeline, type Pen } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow } from './lib/ui';

/** Column, row, width and height of each box, counted in squares of the grid. */
type Cell = readonly [number, number, number, number];
interface Plan { columns: number; rows: number; cells: readonly Cell[] }
export const BENTO: Plan = { columns: 4, rows: 3, cells: [[0, 0, 2, 2], [2, 0, 2, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 2, 1], [2, 2, 2, 1]] };
export const EQUAL: Plan = { columns: 3, rows: 2, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]] };
const GAP = 10;
const STEP = 0.35, FALL = 0.6; // seconds between two boxes, and seconds that one takes
export const END = STEP * 5 + FALL + 0.3;

export const meta: DemoMeta = {
  alt: 'Six boxes in three sizes fill one yellow block with no holes. The biggest box has the coyote. The smaller ones have bars, 5 km, a heart, a route and the days of a week.',
  replay: 'Replay',
  toggle: 'Bento grid',
};

/** Where each box of a plan lies in `area`, with the same space between all of them. */
export function boxes({ columns, rows, cells }: Plan, { x, y, w, h }: Box): Box[] {
  const sw = (w + GAP) / columns, sh = (h + GAP) / rows;
  return cells.map(([cx, cy, cw, ch]) => ({ x: x + cx * sw, y: y + cy * sh, w: cw * sw - GAP, h: ch * sh - GAP }));
}

/** The second at which each box starts to fall. The lowest ones go first, so that no box falls through another. */
export function starts({ cells }: Plan) {
  const order = cells.map((_, i) => i).sort((a, b) => cells[b]![1] + cells[b]![3] - cells[a]![1] - cells[a]![3]);
  return cells.map((_, i) => order.indexOf(i) * STEP);
}

export const bentoText = (on: boolean) =>
  on
    ? 'Six boxes in three sizes fill one block with no holes. The biggest one stands out.'
    : 'Without it, the six boxes are all the same size, so nothing stands out.';

/** What is in each box: parts of a page about walks. The same in both plans. */
const inside: ((pen: Pen, at: Box) => void)[] = [
  (pen, { x, y, w, h }) => pen.hero(x + w / 2, y + h * 0.9, 0, 0, true, INK, 0, Math.min(w / 62, h / 58)),
  (pen, { x, y, w, h }) => [0.4, 0.7, 0.5, 0.9, 0.65].forEach((k, i) => box(pen, { x: x + w * (0.15 + i * 0.15), y: y + h * (0.88 - k * 0.72), w: w * 0.1, h: h * k * 0.72 }, GREY)),
  (pen, { x, y, w, h }) => {
    const size = fitted(pen, '5 km', 24, w * 0.8);
    pen.label('5 km', x + w / 2, y + h / 2 + size * pen.px * 0.35, { size, align: 'center' });
  },
  (pen, { x, y, w, h }) => drawHeart(pen.c, x + w / 2, y + h / 2, Math.min(w, h) * 0.3),
  (pen, { x, y, w, h }) => {
    const at = (k: number): [number, number] => [x + w * (0.14 + k * 0.72), y + h * (0.5 + Math.sin(k * 7) * 0.24)];
    dot(pen, ...at(0), 5, INK);
    arrow(pen, Array.from({ length: 25 }, (_, i) => at(i / 24)), INK, { from: at(0.88) });
  },
  (pen, { x, y, w, h }) => {
    const r = w * 0.045;
    for (let day = 0; day < 7; day++) {
      const cx = x + w * (0.14 + day * 0.12);
      if (day < 4) dot(pen, cx, y + h / 2, r, INK);
      ring(pen, cx, y + h / 2, r, INK);
    }
  },
];

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => bentoText(on),
    draw(pen, u, _, on) {
      const { c, H } = pen, page = appWindow(pen, H - 16), plan = on ? BENTO : EQUAL, late = starts(plan);
      const area = { x: page.x + 24, y: page.y + 24, w: page.w - 48, h: page.h - 48 };
      if (on) markedBox(pen, { x: area.x - GAP, y: area.y - GAP, w: area.w + GAP * 2, h: area.h + GAP * 2 }, 4);
      c.beginPath();
      c.rect(page.x, page.y + 2, page.w, page.h);
      c.clip();
      boxes(plan, area).forEach((at, i) => {
        const above = at.y + at.h - page.y + 4;
        const now = { ...at, y: at.y - above * (1 - glide(u, late[i]!, FALL)) };
        box(pen, now, '#fff', INK, 2, 4);
        inside[i]!(pen, now);
      });
    },
  });
