import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { drawSword } from './lib/game-design';
import { drawEnemy } from './lib/game-dev';
import { rays } from './lib/shapes';
import { clamp, glide, GREY, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2;
const LEAD = 0.4, AFTER = 0.5; // seconds before the warning, and after the hit
const RAISE = 0.12, STRIKE = 0.06; // seconds to lift the sword, and to bring it down
const REACT = 0.25, LEAP = 0.1; // seconds he needs to see the warning, and to get out. Only an example for this figure
const THROWN = 0.1; // seconds he flies when he is hit
const LONGEST = 0.9;

export const meta: DemoMeta = {
  alt: 'An enemy lifts a big sword, and a mark on the ground shows where it will land. The coyote sees it and jumps out of the mark.',
  replay: 'Replay',
};

const warning = (value: number, on: boolean) => (on ? value / 1000 : 0);
export const getsAway = (value: number, on: boolean) => warning(value, on) >= REACT + LEAP;

/** What moves, s seconds after the warning starts. Each part goes from 0 to 1: the sword up, the sword down, the coyote out of the mark. */
export function moves(s: number, value: number, on: boolean) {
  const hit = warning(value, on), lifted = getsAway(value, on) ? glide(s, hit + 0.15, 0.25) : 0; // ready for the next attack
  return {
    up: hit ? glide(s, 0, Math.min(RAISE, hit / 2)) : 0,
    down: clamp((s - hit + STRIKE) / STRIKE + 1e-9) * (1 - lifted),
    away: hit ? clamp((Math.min(s, getsAway(value, on) ? s : hit) - REACT) / LEAP + 1e-9) : 0,
  };
}

export function telegraphText(value: number, on: boolean) {
  const slower = `Shown ${SLOW} times slower.`, none = 'the hit comes with no warning, and the coyote cannot get away.';
  if (!on) return `Without it, ${none} ${slower}`;
  if (!value) return `At 0 ms ${none} ${slower}`;
  const start = `The enemy lifts the sword ${pageValue(value, { unit: 'ms' })} before the hit.`;
  if (!getsAway(value, on)) return `${start} That is too late, and the coyote is hit. ${slower}`;
  return `${start} The coyote is ${value > 800 ? 'safe long before, so there is no danger' : 'out of the mark in time'}. ${slower}`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (value: number, on: boolean) => LEAD + warning(value, on) + AFTER;
  return timeline(canvas, options, {
    slow: SLOW,
    length,
    rest: length,
    say: telegraphText,
    draw(pen, u, value, on) {
      const { c, W, H, small, line, label, hero } = pen;
      const k = small ? 0.95 : 1.25, y = H - 104, s = u - LEAD;
      const hit = warning(value, on), safe = getsAway(value, on);
      const { up, down, away } = moves(s, value, on);
      const enemy = W / 2 - 138 * k, hand = { x: enemy + 44 * k, y: y - 42 * k }, mark = { x: hand.x + 80 * k, half: 58 * k };
      const READY = -0.75, HIGH = -1.95, LOW = 0.36; // angles of the sword
      const sword = (angle: number, color = INK) => drawSword(c, hand.x, hand.y, angle, 2, { scale: 2 * k, color });
      const tip = (angle: number, long = 118) => [hand.x + Math.cos(angle) * long * k, hand.y + Math.sin(angle) * long * k] as [number, number];
      const spot = (part: number) => mark.x + part * 142 * k;

      if (hit && s >= 0) { // where it will land
        c.fillStyle = ZONE;
        c.fillRect(mark.x - mark.half, y - 62 * k, mark.half * 2, 62 * k);
      }
      line([[0, y], [W, y]], INK, 2);
      if (hit && s >= 0) line([[mark.x - mark.half, y], [mark.x + mark.half, y]], SUN, 6);

      if (safe && away) hero(mark.x, y, 0, 0, true, GREY, 0, 1.6 * k); // where he was
      if (hit && !safe && s >= hit) sword(HIGH, GREY);
      if (safe && s >= hit + 0.15) { // the way of the sword
        const turn = Array.from({ length: 21 }, (_, i) => tip(mix(HIGH + 0.45, LOW - 0.26, i / 20), 132));
        arrow(pen, turn, INK, { dash: [2, 7], from: turn[16] });
      }
      drawEnemy(pen, enemy, y, 2.2 * k);
      if (!safe && down === 1) { // thrown on his back
        c.save();
        c.translate(mix(spot(away), mark.x + 128 * k, clamp((s - hit) / THROWN)) + 18 * k, y - 60 * k);
        c.rotate((-140 * Math.PI) / 180);
        hero(0, 0, 0, 0, true, INK, 0, 1.6 * k);
        c.restore();
      } else hero(spot(away), y - Math.sin(Math.PI * away) * 40 * k, 0, away < 0.5 ? -1 : 1, away === 0 || away === 1, INK, 0, 1.6 * k);
      sword(mix(mix(READY, HIGH, up), LOW, down));
      if (hit && up === 1 && s < hit - STRIKE) rays(pen, ...tip(HIGH), [-3.1, -2.4, -1.7, -1, -0.3], 12 * k, 26 * k, SUN, 3);
      if (down === 1 && (!safe || s < hit + 0.12)) rays(pen, tip(LOW)[0], y - 6, [-2.2, -1.57, -0.9, -0.25], 26 * k, 46 * k, INK, 3);

      const x0 = 40, x1 = W - x0, at = (seconds: number) => mix(x0, x1, seconds / (LEAD + LONGEST + AFTER));
      const from = at(LEAD), to = at(LEAD + hit);
      timeStrip(pen, { x0, x1, y: H - 40, from, to, now: Math.min(at(u), to) });
      label(hit ? `warning ${pageValue(value, { unit: 'ms' })}` : 'hit', (from + to) / 2, H - 60, { align: 'center' });
    },
  });
};
