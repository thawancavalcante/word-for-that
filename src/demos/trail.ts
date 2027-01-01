import { drawSword } from './lib/game-design';
import { GREY, INK, mix, SUN, timeline } from './lib/shared';
import { markedPiece, marker } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 3;
export const SWING = 0.3; // seconds of one swing. The longest trail is as long, so every step of the control shows
export const PAUSE = 0.35; // seconds between the two swings. Longer than any trail, so the first one is gone before the second
export const END = 2 * SWING + PAUSE;
const BACK = -2.7, FRONT = 0; // angles of the sword: over his back, and straight ahead
const REACH = 66; // from the hand to the tip of the sword, for a coyote of scale 1
const HAND = { x: 22, y: 16 }; // from his feet: far enough for the sword to pass his nose

export const meta: DemoMeta = {
  alt: 'The coyote has just swung a sword from its back to the front. A bright curved streak behind the blade shows the way it took.',
  replay: 'Replay',
};

/** Angle of the sword at u seconds: he swings it up over his back, waits, and swings it down to the front. */
export function angle(u: number) {
  const part = (from: number) => Math.max(0, Math.min(1, (u - from) / SWING));
  return u < SWING + PAUSE ? mix(FRONT, BACK, part(0)) : mix(BACK, FRONT, part(SWING + PAUSE));
}

/** The angles between the old end of the trail and the sword. */
export const swept = (u: number, ms: number) => ({ from: angle(u - ms / 1000), to: angle(u) });

export function layout(H: number, px: number, small: boolean) {
  const low = H - 24 - 14 * px, floor = low - 32, k = small ? 2.6 : 3.2;
  return { low, floor, k, hand: floor - HAND.y * k, reach: REACH * k };
}

export function trailText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`;
  if (!on) return `Without it, the sword is up, then down, and it is hard to see the way it took. ${slow}`;
  if (!ms) return `At 0 ms nothing stays behind the sword, so it is hard to see the way it took. ${slow}`;
  return `The streak shows where the blade was in the last ${ms} ms${ms / 1000 >= SWING ? ': the whole swing' : ''}. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => END,
    rest: () => END,
    say: trailText,
    draw(pen, u, value, on, moving) {
      const { c, W, H, px, small, line, label, ground, hero } = pen;
      const { low, floor, k, hand, reach } = layout(H, px, small), x = W / 2, ms = on ? value : 0;
      const sword = (at: number, color = INK) => drawSword(c, x, hand, at, 2, { scale: reach / 59, color });
      const { from, to } = swept(u, ms);

      ground(floor);
      if (u >= SWING + PAUSE) { // where the swing started: only the part behind him
        c.save();
        c.beginPath(); c.rect(0, 0, x - HAND.x * k, H); c.clip();
        sword(BACK, GREY);
        c.restore();
      }
      if (from !== to) {
        // As wide as half the blade at the sword, and thin and pale at its old end.
        const at = (i: number, r: number): [number, number] => [x + Math.cos(mix(from, to, i / 60)) * r, hand + Math.sin(mix(from, to, i / 60)) * r];
        c.beginPath();
        for (let i = 0; i <= 60; i++) c.lineTo(...at(i, reach));
        for (let i = 60; i >= 0; i--) c.lineTo(...at(i, reach * mix(0.97, 0.55, i / 60)));
        c.closePath();
        const start = Math.min(from, to), g = c.createConicGradient(start, x, hand), part = Math.abs(to - from) / (2 * Math.PI);
        const [old, now] = ['rgb(255 198 41/.35)', SUN];
        g.addColorStop(0, from < to ? old : now);
        g.addColorStop(part, from < to ? now : old);
        c.fillStyle = g;
        c.fill();
      }
      sword(to);
      hero(x - HAND.x * k, floor, 0, 0, true, INK, 0, k);

      // The time of the whole figure, with the part that the trail remembers.
      const x0 = 30, T = (s: number) => mix(x0, W - x0, s / END);
      line([[x0, low], [W - x0, low]], INK);
      if (ms) markedPiece(pen, T(Math.max(0, u - ms / 1000)), T(u), low);
      marker(pen, T(u), low);
      if (moving) return;
      label('before', x - (HAND.x + 25) * k - 10, floor - 16 * k, { align: 'right' }); // beside his tail, under the faint sword
      label(ms ? `the last ${ms} ms` : 'now', W - x0, H - 8, { align: 'right' });
    },
  });
