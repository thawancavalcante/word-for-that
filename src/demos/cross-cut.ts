import { arrow } from './lib/arrow';
import { bomb } from './lib/bomb';
import { clamp, GREY, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { house, view, waiting } from './lib/video';

export const PIECE = 0.9; // seconds one piece is on the screen
const HOME = 215; // where his house is; he starts at 0
const RUN = 240; // how far he runs in the whole story

/** A piece of a scene. `from` is its place in the story, from 0 to 1; it lasts a quarter of it. */
interface Piece { scene: 1 | 2; from: number }

/** The pieces in the order people see them. With and without the effect, they are the same four. */
export const order = (on: boolean): Piece[] =>
  on
    ? [{ scene: 1, from: 0 }, { scene: 2, from: 0.25 }, { scene: 1, from: 0.5 }, { scene: 2, from: 0.75 }]
    : [{ scene: 1, from: 0 }, { scene: 1, from: 0.5 }, { scene: 2, from: 0.25 }, { scene: 2, from: 0.75 }];

/** The moment of the story that piece number i shows at second u: it moves only while the piece is on the screen. */
export const storyAt = (u: number, i: number, { from }: Piece) => from + clamp(u / PIECE - i) / 4;

/** How much of the fuse is left, from 1 to 0. */
export const fuseLeft = (story: number) => 1 - 0.85 * story;

export const meta: DemoMeta = {
  alt: 'Four pictures in two rows, one row for each scene. Arrows go down and up between them: the coyote runs, a fuse burns, the coyote is close to its house, the fuse is much shorter.',
  replay: 'Replay',
  toggle: 'Cross-cut',
};

const crossCutText = (on: boolean) =>
  on
    ? 'You see a bit of each scene in turn, so you follow both at once: the coyote runs home, and a fuse burns there.'
    : 'Without it, you see all of scene 1 and then all of scene 2, as if one happened after the other.';

/** Scene one: he runs to his house. */
function running(pen: Pen, story: number) {
  const { line, hero } = pen;
  const x = story * RUN;
  line([[x - 200, 0], [x + 300, 0]], INK);
  for (let at = -160; at < 400; at += 46) line([[at, 12 + (at % 4) * 4], [at + 14, 12 + (at % 4) * 4]], INK, 1.6);
  house(pen, HOME);
  hero(x, 0, 100, 0, true, INK, story * 3.383 - 0.06); // both pieces end on a long step
}

/** Scene two: a fuse gets shorter. */
function burning(pen: Pen, story: number) {
  const { line } = pen, left = fuseLeft(story);
  line([[-200, 0], [200, 0]], INK);
  bomb(pen, 0, 0);
  const at = (k: number): [number, number] => [mix(mix(22, 72, k), mix(72, 78, k), k), mix(mix(-72, -62, k), mix(-62, -10, k), k)];
  const rope = Array.from({ length: 21 }, (_, i) => at((left * i) / 20)), [x, y] = rope[20]!;
  line(rope, INK);
  for (let i = 0; i < 8; i++) {
    const q = (i * Math.PI) / 4 + 0.4 + story * 9;
    line([[x + Math.cos(q) * 5, y + Math.sin(q) * 5], [x + Math.cos(q) * 12, y + Math.sin(q) * 12]], INK, 1.8);
  }
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => PIECE * 4 + 0.3,
    rest: () => PIECE * 4,
    say: (_, on) => crossCutText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, space = small ? 8 : 12, between = small ? 30 : 36;
      const w = (W - 24 - 3 * space) / 4, h = w * 0.94;
      const top = (H - 2 * h - between) / 2, pieces = order(on);
      const place = (i: number) => ({ x: 12 + i * (w + space), y: top + (pieces[i]!.scene - 1) * (h + between), w, h });
      label('scene 1: running home', 12, top - 10, { size });
      label('scene 2: a fuse burns', W - 12, top + 2 * h + between + 8 + size * px, { size, align: 'right' });
      pieces.forEach((piece, i) => {
        const at = place(i), story = storyAt(u, i, piece);
        if (u < i * PIECE) return waiting(pen, at);
        if (piece.scene === 1) view(pen, at, { x: story * RUN + 26, y: -36, wide: 128 }, (p) => running(p, story));
        else view(pen, at, { x: 20, y: -44, wide: 128 }, (p) => burning(p, story));
        const before = i ? place(i - 1) : at;
        if (before.y === at.y) return;
        const down = at.y > before.y, middle = at.x + w / 2, side = before.y + h / 2;
        arrow(pen, [[before.x + w + 6, side], [middle, side], [middle, down ? at.y - 7 : at.y + h + 7]], on ? SUN : GREY, { width: on ? 4 : 2, head: 11 });
      });
    },
  });
