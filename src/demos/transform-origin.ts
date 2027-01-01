import { arrow } from './lib/arrow';
import { dot, outline, ring, type Box } from './lib/shapes';
import { glide, GREY, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { button, buttonSize } from './lib/ui';

const SLOW = 4; // how many times slower than real life it plays
const GROW = 0.3; // seconds that the menu grows
const HOLD = 0.1; // seconds at the end before the play is over
export const FIRST = 0.4; // the size at the start, as a part of the full size. Small, so that the way it grows can be seen
const SEEN = [FIRST, 0.7]; // sizes that stay in the picture as grey outlines

export const meta: DemoMeta = {
  alt: 'A menu grows from the corner at its button. A yellow point marks that corner, which stays still, and a yellow arrow goes from it across the menu.',
  replay: 'Replay',
  toggle: 'Transform origin',
};

/** The point that stays still while the menu grows: the corner at the button, or the middle of the menu. */
export const origin = ({ x, y, w, h }: Box, on: boolean) => (on ? { x, y } : { x: x + w / 2, y: y + h / 2 });

/** The menu at a part of its full size. */
export function sized(full: Box, size: number, on: boolean): Box {
  const from = origin(full, on);
  return { x: mix(from.x, full.x, size), y: mix(from.y, full.y, size), w: full.w * size, h: full.h * size };
}

const originText = (on: boolean) =>
  `${on ? 'The menu grows out of its button: the corner with the yellow point stays still.' : 'Without it, the menu grows from its own middle, away from the button.'} Shown ${SLOW} times slower.`;

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => GROW + HOLD,
    rest: () => GROW,
    say: (_, on) => originText(on),
    draw(pen, u, _, on) {
      const { small } = pen;
      const at = buttonSize(pen, 'Menu', 15), left = small ? 105 : 180, top = small ? 24 : 32;
      button(pen, 'Menu', 15, { x: left, y: top, ...at }, true);
      const full = { x: left, y: top + at.h + 14, w: small ? 250 : 290, h: small ? 218 : 262 };
      const size = mix(FIRST, 1, glide(u, 0, GROW)), now = sized(full, size, on);

      for (const seen of SEEN) if (size > seen) outline(pen, sized(full, seen, on), GREY, 2);
      outline(pen, now, INK, 2.6);

      const from = origin(full, on), ends: [number, number][] = on ? [[1, 1]] : [[0, 0], [1, 0], [0, 1], [1, 1]];
      for (const [kx, ky] of ends) {
        const to = { x: now.x + kx * now.w, y: now.y + ky * now.h }, part = (k: number): [number, number] => [mix(from.x, to.x, k), mix(from.y, to.y, k)];
        arrow(pen, [part(0), part(on ? 0.94 : 0.88)], on ? SUN : INK, { width: on ? 4 : 2 });
      }
      dot(pen, from.x, from.y, 9, on ? SUN : '#fff');
      ring(pen, from.x, from.y, 9, INK, 2);
    },
  });
