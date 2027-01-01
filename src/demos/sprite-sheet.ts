import { arrow } from './lib/arrow';
import { box, outline, type Box } from './lib/shapes';
import { INK, LIGHT_GREY, SUN, timeline, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';

export const meta: DemoMeta = {
  alt: 'One picture with eight drawings of the running coyote, in two rows. One of them is marked, and an arrow goes from the picture to the game, where the coyote has the same pose. Below, one second is cut into equal pieces, one for each frame.',
  replay: 'Replay',
  toggle: 'Sprite sheet',
};

export const COLUMNS = 4, FRAMES = 8;
export const LENGTH = 2.53; // ends in the middle of a frame, at every value
const SPEED = 130; // of the ground, in units per second

/** The frame that the game shows at a moment, from 0 to 7. Without the sheet there is only the first. */
export const frameAt = (u: number, rate: number, on: boolean) => (on ? Math.floor(u * rate) % FRAMES : 0);
/** Which piece of the current second that is. */
export const pieceAt = (u: number, rate: number) => Math.floor(u * rate) - Math.floor(u) * rate;
/** The moment of the run that a frame shows. The eight frames are two steps of each leg and one swing of the tail. */
export const poseTime = (i: number) => ((i + 0.25) / FRAMES) * ((2 * Math.PI) / 13);

export function runText(rate: number, on: boolean) {
  if (!on) return 'Without it, there is only one drawing, so the coyote slides over the ground with stiff legs.';
  if (rate <= 4) return `At ${rate} frames per second, each frame stays so long that the run looks jerky.`;
  if (rate >= 20) return `At ${rate} frames per second, the legs of the coyote move too fast for its speed.`;
  return `The game shows one frame after the other, ${rate} in each second. After frame 8, frame 1 comes again.`;
}

export function layout(W: number, H: number, small: boolean) {
  const cell = small ? 54 : 84, x = small ? 14 : 24, y = small ? 48 : 56;
  const sheet: Box = { x, y, w: cell * COLUMNS, h: (cell * FRAMES) / COLUMNS }, left = sheet.x + sheet.w + (small ? 42 : 54);
  return {
    cell, sheet,
    game: { x: left, y, w: W - x - left, h: W - x - left } satisfies Box,
    second: { x, y: H - (small ? 42 : 48), w: W - 2 * x, h: 24 } satisfies Box,
  };
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: runText,
    draw(pen, u, rate, on) {
      const { W, H, px, small, line, label, hero } = pen, { cell, sheet, game, second } = layout(W, H, small), now = frameAt(u, rate, on);
      const run = (i: number, x: number, y: number, scale: number) => hero(x, y, 100, 0, true, INK, poseTime(i), scale);

      for (let i = 0; i < (on ? FRAMES : 1); i++) {
        const at = { x: sheet.x + (i % COLUMNS) * cell, y: sheet.y + Math.floor(i / COLUMNS) * cell, w: cell, h: cell };
        box(pen, at, on && i === now ? ZONE : '#fff', LIGHT_GREY);
        run(i, at.x + cell * 0.51, at.y + cell * 0.88, cell / 62);
      }
      const picture = on ? sheet : { ...sheet, w: cell, h: cell };
      outline(pen, picture, INK, 3);
      if (on) outline(pen, { x: sheet.x + (now % COLUMNS) * cell, y: sheet.y + Math.floor(now / COLUMNS) * cell, w: cell, h: cell }, SUN, 4);
      label('one picture', sheet.x, sheet.y - 10 * px);
      const way = picture.y + picture.h / 2;
      arrow(pen, [[picture.x + picture.w + 8, way], [game.x - 8, way]], on ? SUN : INK, { width: 4, head: 11 });

      frame(pen, game, () => {
        const ground = game.y + game.h * 0.82;
        line([[game.x, ground], [game.x + game.w, ground]], INK);
        for (let x = game.x - ((u * SPEED) % 60); x < game.x + game.w; x += 60) line([[x, ground + 12], [x + 22, ground + 12]], INK);
        run(now, game.x + game.w / 2, ground, game.w / 84);
      });
      label('in the game', game.x, game.y - 10 * px);

      const pieces = on ? rate : 1, wide = second.w / pieces;
      if (on) box(pen, { ...second, x: second.x + pieceAt(u, rate) * wide, w: wide }, SUN);
      for (let i = 1; i < pieces; i++) line([[second.x + i * wide, second.y], [second.x + i * wide, second.y + second.h]], INK);
      outline(pen, second, INK);
      label('1 second', second.x, second.y - 9 * px);
    },
  });
