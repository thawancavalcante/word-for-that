import { arrow } from './lib/arrow';
import { glide, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { cameraMove, house, stones, type Aim, type Thing } from './lib/video';

export const TURN = 1.8; // seconds the camera turns
const HOLD = 0.4; // seconds before and after
const SIDE = 48; // degrees from the middle to each of the two things

const at = (angle: number, far: number) => ({ x: Math.sin((angle * Math.PI) / 180) * far, deep: Math.cos((angle * Math.PI) / 180) * far });

export const HIM = at(-SIDE, 80);
export const HOUSE = at(SIDE, 115);

/** Where the camera points at second u of the turn. It never leaves its place. */
export const aimAt = (u: number, on: boolean): Aim => ({ x: 0, turn: on ? mix(-SIDE, SIDE, glide(u, 0, TURN)) : -SIDE });

const things: Thing[] = [
  { ...HOUSE, map: 0.46, draw: (pen) => house(pen, -40, true) },
  { ...HIM, map: 0.62, draw: ({ hero }) => hero(0, 0, 0, 0, true, INK) },
  ...stones([-66, -57, -34, -18, -4, 12, 27, 38, 60].map((angle, i) => { const { x, deep } = at(angle, 78 + ((i * 7) % 22)); return [x, deep]; })),
];

export const meta: DemoMeta = {
  alt: 'Two pictures: the coyote looks to the right, and then a house. Below, the same place from above: one camera stays where it is and turns from the coyote to the house.',
  replay: 'Replay',
  toggle: 'Pan',
};

const panText = (on: boolean) =>
  on
    ? 'The camera stays in its place and turns to the right, from the coyote to the house it looks at.'
    : 'Without it, the camera does not turn. The coyote looks at something, and you never see that it is a house.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => TURN + 2 * HOLD,
    rest: () => TURN + HOLD,
    say: (_, on) => panText(on),
    draw(pen, u, _, on, moving) {
      const start = aimAt(0, on), now = aimAt(u - HOLD, on), radius = 48;
      cameraMove(pen, {
        start, now, moving, before: things, things,
        under(p) { // three legs
          for (const angle of [-90, 30, 150]) {
            const q = (angle * Math.PI) / 180;
            p.line([[0, 0], [Math.cos(q) * 22, Math.sin(q) * 22]], INK, 2);
          }
        },
        mark(p) {
          if (now.turn - start.turn < 34) return;
          const curve = Array.from({ length: 25 }, (_, i) => at(mix(start.turn, now.turn, i / 24), radius)).map(({ x, deep }) => [x, -deep] as [number, number]);
          arrow(p, curve, SUN, { width: 4, head: 12, from: curve[21] });
        },
      });
    },
  });
