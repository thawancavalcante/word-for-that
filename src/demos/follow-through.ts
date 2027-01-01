import { pageValue } from '../lib/prompt';
import { bentHero, type Bend } from './lib/animation';
import { clamp, GREY, INK, mix, SUN, timeline, type HeroPose, type Pen } from './lib/shared';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2; // how many times slower than real life it plays
export const STOP = 0.8; // seconds he runs before he stops
const HOLD = 0.2; // seconds he stands at the end before the play is over
const STRIP = STOP + 0.9; // seconds in the whole width of the strip: the longest play
const FARTHEST = 0.25; // the moment, as a part of the swinging, when the parts lean most to the front. It leaves a yellow copy

export const meta: DemoMeta = {
  alt: 'The coyote runs and stops. Its ears and tail swing forward, then back, and settle after its body is still. That time is marked on a strip of time.',
  replay: 'Replay',
};

/** Seconds that the loose parts move after the body stops. */
const after = (value: number, on: boolean) => (on ? value / 1000 : 0);

/** How the ears and the tail lean, u seconds after the start: -1 is behind the body, 0 is at rest, above 0 is forward. */
export function lean(u: number, value: number, on: boolean) {
  if (!on) return 0;
  const k = clamp((u - STOP) / after(value, on));
  return -Math.cos(k * 4 * Math.PI) * (1 - k);
}

export function followText(value: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`;
  if (!on) return `Without it, the ears and tail stop with the body, as if made of wood. ${slow}`;
  return `The body stops. The ears and tail keep moving for ${pageValue(value, { unit: 'ms' })}. ${slow}`;
}

/** Moves the points of the ears and of the tail. */
const swing = (lean: number): Bend => (x, y) =>
  y < -36 ? [x - lean * 1.2 * (y + 36), y] : x < -12 && y < -9 ? [x, y + lean * 0.9 * (x + 12)] : [x, y];

/** Only the ears and the tail, for the yellow copy behind the coyote. */
function loose(pen: Pen, pose: HeroPose, lean: number, scale: number) {
  const { c } = pen;
  c.save();
  c.beginPath();
  c.rect(pose.x - 60 * scale, pose.y - 60 * scale, 120 * scale, 27 * scale); // the ears, down to y = -33
  c.rect(pose.x - 60 * scale, pose.y - 60 * scale, 48 * scale, 60 * scale); // the tail, up to the line of the body
  c.clip();
  bentHero(pen, pose, swing(lean), SUN, { scale });
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: (value, on) => STOP + after(value, on) + HOLD,
    rest: (value, on) => STOP + after(value, on),
    say: followText,
    draw(pen, time, value, on) {
      const { W, H, small, label, ground } = pen;
      const swinging = after(value, on), end = STOP + swinging, u = Math.min(time, end);
      const y = H - 104, low = H - 40, size = small ? 2.6 : 3.3, x = W * 0.68;
      const where = (s: number) => mix(-90, x, clamp(s / STOP));
      const stopped = u >= STOP, front = STOP + swinging * FARTHEST;

      const before = 0.423; // a grey copy of the run stays, to compare: here his legs are far apart
      if (u > before) {
        bentHero(pen, { x: where(before), y, vx: 100, vy: 0, on: true }, swing(lean(before, value, on)), GREY, { t: before, scale: size });
      }
      const now = { x: where(u), y, vx: stopped ? 0 : 100, vy: 0, on: true };
      if (on && u >= front) loose(pen, now, lean(front, value, on), size);
      bentHero(pen, now, swing(lean(u, value, on)), INK, { t: u, scale: size });
      ground(y);
      if (stopped) label(on ? 'tail and ears go on' : 'all stops at once', x, y - 46 * size - 22, { align: 'center' });

      const x0 = 40, at = (s: number) => mix(x0, W - x0, s / STRIP);
      timeStrip(pen, { x0, x1: W - x0, y: low, from: at(STOP), to: at(end), now: at(u) });
      label('body stops', at(STOP) - 8, low - 20, { align: 'right' });
      if (on) label(pageValue(value, { unit: 'ms' }), at(STOP) + 8, low - 20);
    },
  });
