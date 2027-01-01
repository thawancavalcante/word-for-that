import { pageValue } from '../lib/prompt';
import { drawFireball } from './lib/game-design';
import { clamp, drawHero, INK, mix, SUN, timeline } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { apart, putBack } from './lib/visual-effects';

export const SLOW = 2;
const FLY = 0.4; // seconds a fireball flies
export const CYCLE = 1.2; // seconds from one hit to the next: longer than any flash, so he is himself again before it
export const END = CYCLE + FLY; // the second hit, which is the still

export const meta: DemoMeta = {
  alt: 'A fireball touches the nose of the coyote, and the whole coyote is bright yellow. A strip of time below shows the yellow getting weaker after the hit, until it is gone.',
  replay: 'Replay',
  stillWhenCalm: true,
};

/** Seconds since the last hit, or null before the first one. */
export const sinceHit = (u: number) => (u >= END ? u - END : u >= FLY ? u - FLY : null);

/** How yellow he is, from 0 to 1: all at once at the hit, then less and less. */
export function flash(u: number, ms: number) {
  const s = sinceHit(u);
  return s === null || !ms ? 0 : Math.max(0, 1 - (s * 1000) / ms);
}

/** How far the fireball is on its way, from 0 to 1, or null when there is none. */
export function flight(u: number) {
  const s = u >= CYCLE ? u - CYCLE : u;
  return u >= END ? 1 : s <= FLY ? s / FLY : null;
}

export function flashText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, time = pageValue(ms, { unit: 'ms' });
  const same = 'the fireball hits, but nothing on the coyote changes, so the hit is easy to miss.';
  if (!on) return `Without it, ${same} ${slow}`;
  if (!ms) return `At ${time}, ${same} ${slow}`;
  if (ms >= 500) return `The whole coyote turns yellow, and the yellow is gone after ${time}. That is too slow for a quick hit. ${slow}`;
  return `The fireball hits, and the whole coyote turns yellow at once. The yellow is gone after ${time}. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const paper = document.createElement('canvas');
  return timeline(canvas, options, {
    slow: SLOW,
    length: () => END,
    rest: () => END,
    say: flashText,
    draw(pen, u, value, on) {
      const { c, W, H, px, line, label, ground, hero } = pen, ms = on ? value : 0;
      const floor = H - 104, k = (floor - 24) / 48, x = W * 0.36;
      ground(floor);
      hero(x, floor, 0, 0, true, INK, 0, k);
      const strong = flash(u, ms);
      if (strong) {
        apart(pen, paper, (p) => drawHero(p, { x, y: floor, vx: 0, vy: 0, on: true }, INK, { scale: k }), SUN);
        c.globalAlpha = strong;
        putBack(pen, paper);
        c.globalAlpha = 1;
      }
      const way = flight(u), r = 4 * k;
      if (way !== null) {
        c.save(); // the fireball of the lib flies to the right
        c.scale(-1, 1);
        drawFireball(c, -mix(W + 3 * r, x + 25.5 * k + r, way), floor - 26 * k, r);
        c.restore();
      }

      // From one fireball to the next: how yellow he is after the hit.
      const x0 = 30, low = H - 14 - 15 * px, X = (s: number) => mix(x0, W - x0, s / CYCLE), hit = X(FLY), end = X(FLY + ms / 1000);
      if (ms) {
        c.fillStyle = SUN;
        c.beginPath();
        c.moveTo(hit, low - 26); c.lineTo(end, low); c.lineTo(hit, low);
        c.fill();
        const time = pageValue(ms, { unit: 'ms' }), half = textWidth(pen, time, 15) / 2;
        label(time, clamp((hit + end) / 2, hit + half, W - x0 - half), low - 33, { align: 'center' });
      }
      line([[x0, low], [W - x0, low]], INK);
      line([[hit, low - 26], [hit, low + 6]], INK, 3);
      label('hit', hit, low + 9 + 13 * px, { align: 'center' });
      if (pen.moving) line([[X(u % CYCLE), low - 12], [X(u % CYCLE), low + 6]], INK);
    },
  });
};
