import { bentHero, type Bend } from './lib/animation';
import { box } from './lib/shapes';
import { GREY, INK, LIGHT_GREY, mix, SUN, timeline, type HeroPose, type Pen } from './lib/shared';
import { textWidth } from './lib/text';
import { markedPiece, marker } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

export const WALK = 2; // seconds
const WAGS = 5; // times the tail goes up and down
const STEPS = 4.5; // half turns of the legs. They are far apart at the end

export const meta: DemoMeta = {
  alt: 'The coyote walks and wags its tail at the same time. Two yellow tails show how far it goes up and down. Below, two bars of time: its legs move the whole time, and so does its tail.',
  replay: 'Replay',
  toggle: 'Secondary action',
};

export const UP = 1.5, DOWN = -0.9; // how far the tail goes. 0 is a tail that does nothing

/** Where the tail is, u seconds after the start. */
export const wag = (u: number, on: boolean) => (on ? mix(DOWN, UP, (1 + Math.sin((u / WALK) * WAGS * 2 * Math.PI)) / 2) : 0);

const secondaryText = (on: boolean) =>
  on ? 'The walk is the main movement. The coyote also wags its tail as it walks, and that shows that it is happy.'
    : 'Without it, the coyote only walks. Its tail does nothing, so you cannot tell how it feels.';

/** The clock of `drawHero` for a walk. Its own is for a run. */
const clock = (u: number) => ((u / WALK) * STEPS * Math.PI) / 26;

/** Moves only the tail. A running coyote lifts it a little with each step; this takes that away. */
const tail = (up: number, t: number): Bend => (x, y) =>
  x < -12 && y < -9 ? [x, y - Math.sin(t * 13) * 2 + up * 0.9 * (x + 12)] : [x, y];

/** Only the tail in yellow, at the end of its way up or down. */
function farthest(pen: Pen, pose: HeroPose, up: number, scale: number) {
  const { c } = pen;
  c.save();
  c.beginPath();
  c.rect(pose.x - 60 * scale, pose.y - 60 * scale, 52 * scale, 60 * scale); // up to the line of the body, which covers the end
  c.clip();
  bentHero(pen, { ...pose, vx: 0 }, tail(up, 0), SUN, { scale, width: 1.7 });
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => WALK,
    rest: () => WALK,
    say: (_, on) => secondaryText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, line, label, ground } = pen;
      const y = H - 104, size = small ? 3 : 4.2, t = clock(u);
      const pose = (s: number): HeroPose => ({ x: mix(small ? 84 : 122, W * 0.7, s / WALK), y, vx: 100, vy: 0, on: true });
      bentHero(pen, pose(0), tail(0, 0), GREY, { scale: size, width: 1.5 }); // where he started
      if (on) for (const up of [UP, DOWN]) farthest(pen, pose(u), up, size);
      bentHero(pen, pose(u), tail(wag(u, on), t), INK, { t, scale: size, width: 1.5 });
      ground(y);

      const x0 = 40 + textWidth(pen, 'legs', 15) + 16, x1 = W - 40;
      for (const [text, row] of [['legs', H - 66], ['tail', H - 26]] as const) {
        label(text, 40, row + 5 * px);
        if (text === 'legs') box(pen, { x: x0, y: row - 9, w: x1 - x0, h: 18 }, LIGHT_GREY, INK);
        else if (on) markedPiece(pen, x0, x1, row);
        else line([[x0, row], [x1, row]], INK, 2);
        if (pen.moving) marker(pen, mix(x0, x1, u / WALK), row);
      }
    },
  });
