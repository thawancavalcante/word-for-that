import { arrow } from './lib/arrow';
import { clamp, GREY, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { cameraMove, house, mountain, stones, type Aim, type Thing } from './lib/video';

export const SECONDS = (9 * 2 * Math.PI) / 26; // nine whole steps, so that he ends on a long step, as he starts
const FROM = -122, TO = 140; // the way he runs, on the plan

/** How far along he is at second u. */
const runAt = (u: number) => FROM + (TO - FROM) * clamp(u / SECONDS);

/** The camera at second u: beside him, always pointing the same way. */
export const aimAt = (u: number, on: boolean): Aim => ({ x: on ? runAt(u) : FROM, turn: 0 });

export const him = (u: number, color = INK): Thing =>
  ({ x: runAt(u), deep: 66, map: 0.62, draw: ({ hero }) => hero(0, 0, 100, 0, true, color, u + Math.PI / 52) });

const place: Thing[] = [
  { x: -155, deep: 115, map: 0.44, draw: (pen) => house(pen, -40, true) },
  { x: 169, deep: 115, map: 0.5, draw: (pen) => mountain(pen, { x: -55, y: -64, w: 110, h: 70 }) },
  ...stones([[-138, 60], [-100, 80], [-84, 58], [-50, 88], [-20, 62], [14, 84], [44, 58], [76, 90], [112, 62], [154, 82]]),
];

export const meta: DemoMeta = {
  alt: 'Two pictures: the coyote runs past a house, and then past a mountain, always in the middle. Below, the same place from above: the camera moves along a track beside the coyote.',
  replay: 'Replay',
  toggle: 'Tracking shot',
};

const trackingText = (on: boolean) =>
  on
    ? 'The camera travels beside the coyote at the same speed. The coyote stays in the middle, and the place behind it changes.'
    : 'Without it, the camera stays where it is. The coyote runs out of the picture, and only the house is left.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => trackingText(on),
    draw(pen, u, _, on, moving) {
      const start = aimAt(0, on), now = aimAt(u, on);
      cameraMove(pen, {
        start, now, moving, before: [...place, him(0)], things: [...place, him(u)], was: him(0, GREY),
        under(p) { // the track
          if (on) for (const y of [-9, 9]) p.line([[FROM - 14, y], [TO + 20, y]], LIGHT_GREY, 3);
        },
        mark(p) {
          if (now.x - start.x > 60) arrow(p, [[start.x + 20, 0], [now.x - 20, 0]], SUN, { width: 4, head: 12 });
        },
      });
    },
  });
