import { bomb } from './lib/bomb';
import { drawCoin, drawHeart, drawSword } from './lib/game-design';
import { box, dot, ring } from './lib/shapes';
import { INK, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { apart, putBack } from './lib/visual-effects';

export const meta: DemoMeta = {
  alt: 'Three shelves full of bombs, coins, hearts, boxes and balls, with one sword among them. Only the sword has a bright line around it.',
};

type Kind = 'bomb' | 'coin' | 'heart' | 'box' | 'ball' | 'sword';
const OTHERS: Kind[] = ['bomb', 'heart', 'box', 'coin', 'ball'];

/** What stands on the three shelves, and where. The only sword is beside the middle, so that it does not stand out by its place. */
export function shelves(W: number, H: number, small: boolean) {
  const columns = small ? 5 : 7, wide = (W - 40) / columns, high = (H - 32) / 3, sword = (columns + 1) / 2;
  const things = Array.from({ length: 3 * columns }, (_, i) => {
    const row = Math.floor(i / columns), column = i % columns;
    const kind = row === 1 && column === sword ? 'sword' : OTHERS[(column + row * 2) % OTHERS.length]!;
    return { kind, x: 20 + (column + 0.5) * wide, shelf: 8 + (row + 1) * high };
  });
  return { things, wide, scale: high / 82 };
}

export function outlineText(value: number, on: boolean) {
  const lost = 'the sword gets lost among the other things on the shelves.';
  if (!on) return `Without it, ${lost}`;
  if (!value) return `At 0 px there is no line, so ${lost}`;
  if (value >= 12) return `At ${value} px, the line is so thick that it looks like a yellow patch behind the sword.`;
  return `The sword has a line of ${value} px all around it, so you find it at once. The other things have none.`;
}

/** One thing that stands at 0, 0. */
function draw(pen: Pen, kind: Kind) {
  const { c } = pen;
  if (kind === 'bomb') bomb(pen, 0, 0);
  if (kind === 'coin') drawCoin(c, 0, -20, 19);
  if (kind === 'heart') drawHeart(c, 0, -20, 19);
  if (kind === 'sword') drawSword(c, 0, -10, -Math.PI / 2, 1);
  if (kind === 'ball') { dot(pen, 0, -22, 21, '#fff'); ring(pen, 0, -22, 21, INK); ring(pen, 0, -22, 9, INK); }
  if (kind === 'box') {
    box(pen, { x: -23, y: -42, w: 46, h: 41 }, '#fff', INK);
    c.beginPath(); c.moveTo(-23, -28); c.lineTo(23, -28); c.moveTo(0, -42); c.lineTo(0, -28); c.stroke();
  }
}

export const create: DemoModule['create'] = (canvas, options) => {
  const paper = document.createElement('canvas');
  return timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: outlineText,
    draw(pen, _, value, on) {
      const { c, W, H, px, line, small } = pen, { things, scale } = shelves(W, H, small);
      const put = (to: CanvasRenderingContext2D, { kind, x, shelf }: (typeof things)[number]) => {
        to.save();
        to.translate(x, shelf);
        to.scale(scale, scale);
        draw({ ...pen, c: to }, kind);
        to.restore();
      };
      for (const shelf of new Set(things.map((t) => t.shelf))) line([[12, shelf], [W - 12, shelf]], INK);
      for (const thing of things) put(c, thing);
      const sword = things.find((t) => t.kind === 'sword')!;
      if (!on || !value) return;
      // Copies of its shape moved in every direction, and some moved less, so that a thick line has no hole.
      apart(pen, paper, (p) => put(p, sword), SUN);
      const dots = c.getTransform().a;
      for (let r = value * px * dots, turns = 120; r > 0; r -= 8 * dots, turns = 40) {
        for (let i = 0; i < turns; i++) putBack(pen, paper, Math.cos((i * 2 * Math.PI) / turns) * r, Math.sin((i * 2 * Math.PI) / turns) * r);
      }
      put(c, sword);
    },
  });
};
