import { pageValue } from '../lib/prompt';
import { trail } from './lib/game-dev';
import { box, dot } from './lib/shapes';
import { hop, INK, SUN, timeline } from './lib/shared';
import { markedPiece } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 3; // how many times slower than real life it plays
const AIR = 0.6; // seconds in the air in each jump
export const EARLY = 75; // ms: he always presses this long before he lands
const PRESS = AIR - EARLY / 1000;
const END = AIR * 1.5; // the top of the second jump
const BLOCK = 1.38; // where the block starts, in jumps from the start
const STOP = 1.2; // where he stands when the block stops him
const LONG = 200; // ms: a longer buffer keeps presses that the player has given up on

export const meta: DemoMeta = {
  alt: 'The coyote comes down from a jump and presses jump again just before it lands. If the press is remembered, the coyote jumps over a block. If not, it runs into the block.',
  replay: 'Replay',
};

/** Whether the early press is still remembered when he lands. */
export const counts = (ms: number, on: boolean) => on && ms >= EARLY;

/** Where he is at a moment: how far, in jumps from the start, and how high, from 0 to 1. */
export function spot(t: number, again: boolean) {
  const far = t / AIR, air = far < 1 || again;
  return { far: air ? far : Math.min(far, STOP), height: air ? hop(far % 1) : 0, rising: far % 1 < 0.5, air };
}

export function bufferText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(ms, { unit: 'ms' });
  if (!on) return `Without it, a jump pressed ${EARLY} ms before landing is ignored, and the coyote runs into the block. ${slow}`;
  if (!counts(ms, on)) return `Pressed ${EARLY} ms before landing, remembered for ${value}: forgotten too soon, so the coyote does not jump. ${slow}`;
  if (ms > LONG) return `Remembered for ${value}: the coyote jumps, but it may also jump when the player no longer wants it. ${slow}`;
  return `Pressed ${EARLY} ms before landing, remembered for ${value}: the coyote jumps as soon as it lands. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => END + 0.1,
    rest: () => END,
    say: bufferText,
    draw(pen, u, value, on) {
      const { W, H, small, line, label, ground, hero } = pen;
      const now = Math.min(u, END), ms = on ? value : 0, again = counts(value, on);
      const y = H - 116, low = H - 50, size = small ? 1.2 : 1.5, top = small ? 118 : 160;
      const x = (far: number) => W * (0.1 + 0.37 * far);
      const feet = (t: number): [number, number] => {
        const { far, height } = spot(t, again);
        return [x(far), y - height * top];
      };

      ground(y);
      const tall = small ? 44 : 58;
      box(pen, { x: x(BLOCK), y: y - tall, w: x(2.88 - BLOCK) - x(BLOCK), h: tall }, '#fff', INK, 2, [6, 6, 0, 0]);

      // Yellow while the press is remembered, and in the jump that comes from it.
      const kept = again ? END : PRESS + ms / 1000;
      trail(pen, feet, 0, Math.min(now, PRESS), INK, [2, 6]);
      trail(pen, feet, kept, Math.min(now, AIR), INK, [2, 6]);
      if (ms) {
        trail(pen, feet, PRESS, Math.min(now, kept, AIR), SUN);
        trail(pen, feet, AIR, Math.min(now, kept), SUN); // on its own, so the path has a sharp corner at the landing
      }
      const { far, height, rising, air } = spot(now, again);
      hero(x(far), y - height * top, !air && far < STOP ? 300 : 0, rising ? -1 : 1, !air, INK, u, size);
      if (now >= PRESS) {
        const [px, py] = feet(PRESS);
        dot(pen, px, py, 5.5, INK);
        if (now > AIR) label('press', px - 14, py + 5, { align: 'right' });
      }

      // Time, with how long the press is remembered. He moves at one speed, so each moment is right below its place in the jump.
      const at = (t: number) => x(t / AIR), landing = at(AIR);
      line([[at(0), low], [at(END), low]], INK, 2);
      if (now >= PRESS) {
        if (ms) markedPiece(pen, at(PRESS), at(Math.min(now, PRESS + ms / 1000)), low);
        else line([[at(PRESS), low - 9], [at(PRESS), low + 9]], INK, 5);
        if (ms) label(`buffer ${pageValue(ms, { unit: 'ms' })}`, at(PRESS), low + 34);
        else label('press', at(PRESS) + 3, low + 34, { align: 'right' }); // it ends at its own mark, away from the landing
      }
      line([[landing, low - 14], [landing, low + 9]], INK, 2);
      label('landing', landing - 1, low - 21);
    },
  });
