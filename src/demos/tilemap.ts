import { drawPiece } from './lib/game-dev';
import { box, type Box } from './lib/shapes';
import { INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

/** The map: each letter is the piece that goes in that square, and a dot is an empty square. */
export const MAP = [
  '..........',
  '....BBBBL.',
  '........L.',
  '.BB.....L.',
  '........L.',
  'GGGG.GGGGG',
  'DDDD.DDDDD',
];
export const PIECES = ['D', 'B', 'L', 'G'] as const; // deep ground, brick, ladder, grass: in the order they are placed
type Piece = (typeof PIECES)[number];

/** Every square that is not empty, in the order the level gets built: one piece after the other. */
export const squares = PIECES.flatMap((piece) =>
  MAP.flatMap((row, y) => [...row].flatMap((letter, x) => (letter === piece ? [{ piece, x, y }] : []))));
export const used = (piece: Piece) => squares.filter((q) => q.piece === piece).length;

const EACH = 0.075; // seconds for one square

export const meta: DemoMeta = {
  alt: 'On the left, four small square pictures: grass, ground, brick and ladder. On the right, a whole level on a grid, built only from copies of these four. Without a tilemap, the level is one big picture.',
  replay: 'Replay',
  toggle: 'Tilemap',
};

export const tilemapText = (on: boolean) => (on
  ? `${PIECES.length} small pieces build the whole level. Yellow shows one piece and its copies. The grass is used ${used('G')} times.`
  : 'Without it, the level is one big picture. To change one corner, someone has to draw that part again.');

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => squares.length * EACH + 0.4,
    rest: () => squares.length * EACH,
    say: (_value, on) => tilemapText(on),
    draw(pen, u, _value, on) {
      const { c, W, H, small, line, label, hero } = pen;
      const t = small ? 32 : 44, wide = MAP[0]!.length * t, tall = MAP.length * t;
      const left = on ? W - wide - (small ? 10 : 30) : (W - wide) / 2, top = (H - tall) / 2 + (small ? 14 : 12);
      const at = (x: number, y: number): Box => ({ x: left + x * t, y: top + y * t, w: t, h: t });
      const done = Math.min(1, u / (squares.length * EACH));
      const placed = Math.min(squares.length, Math.floor(u / EACH + 1e-6)), now = squares[Math.max(0, placed - 1)]!.piece;

      if (on) {
        for (let x = 1; x < MAP[0]!.length; x++) line([[left + x * t, top], [left + x * t, top + tall]], LIGHT_GREY, 1);
        for (let y = 1; y < MAP.length; y++) line([[left, top + y * t], [left + wide, top + y * t]], LIGHT_GREY, 1);
        for (const { piece, x, y } of squares.slice(0, placed)) {
          box(pen, at(x, y), piece === now ? SUN : '#fff', INK, 1.6);
          drawPiece(pen, piece, at(x, y));
        }
        // The four pieces, in the order of the level from top to bottom.
        const gap = small ? 14 : 24, side = small ? 14 : 44, high = PIECES.length * t + (PIECES.length - 1) * gap;
        (['B', 'L', 'G', 'D'] as const).forEach((piece, i) => {
          const place = { x: side, y: top + (tall - high) / 2 + i * (t + gap), w: t, h: t };
          box(pen, place, piece === now ? SUN : '#fff', INK, 2.4);
          drawPiece(pen, piece, place);
        });
        label('tileset', side, top - 12);
      } else {
        // One picture, drawn from left to right. It has lines only around each thing.
        c.save();
        c.beginPath();
        c.rect(left, top, wide * done, tall);
        c.clip();
        for (const { piece, x, y } of squares) {
          const { x: a, y: b } = at(x, y), same = (dx: number, dy: number) => MAP[y + dy]?.[x + dx] === piece;
          if (piece === 'L' || piece === 'G') drawPiece(pen, piece, at(x, y));
          if (piece === 'L') continue;
          if (!same(-1, 0)) line([[a, b], [a, b + t]], INK);
          if (!same(1, 0)) line([[a + t, b], [a + t, b + t]], INK);
          if (piece !== 'D') line([[a, b], [a + t, b]], INK);
          if (piece === 'B') line([[a, b + t], [a + t, b + t]], INK);
        }
        c.restore();
      }
      const ground = on ? placed > squares.findIndex((q) => q.piece === 'G' && q.x === 6) : done > 0.72;
      if (ground) hero(left + 6.3 * t, top + 5 * t, 0, 0, true, INK, 0, t / 44);
      line([[left, top], [left + wide, top], [left + wide, top + tall], [left, top + tall], [left, top]], INK, 2.4);
      label(on ? 'level' : 'one big picture', left, top - 12);
    },
  });
