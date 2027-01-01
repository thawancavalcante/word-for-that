import { pageValue } from '../lib/prompt';
import { drawHeart } from './lib/game-design';
import { drawHero, GREY, INK, SUN, timeline } from './lib/shared';
import { spikes } from './lib/shapes';
import { markedPiece } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2; // how many times slower than real life it plays
const FIRST = 0.3; // seconds until the first spikes
const SPIKES = [0, 230, 460, 690]; // ms after the first spikes when he runs over each group
const END = 950; // ms after the first spikes: he is past all of them
const HEARTS = 5;
const BLINK = 110; // ms that he is there, and then that he is nearly gone. As played, fewer than 3 flashes per second: more is not safe
const LONG = 1200; // ms: longer protects him long after the danger

export const meta: DemoMeta = {
  alt: 'The coyote runs over four groups of spikes. The first one takes a heart. Then the coyote blinks and nothing hurts it for a moment. Without that moment, every group takes a heart.',
  replay: 'Replay',
  toggle: 'Invincibility frames',
};

/** When spikes hurt him: only when he is not safe from the hit before. */
export function hits(ms: number, on: boolean) {
  const list: number[] = [];
  for (const t of SPIKES) if (!on || !list.length || t - list.at(-1)! >= ms) list.push(t);
  return list;
}

export function framesText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(ms, { unit: 'ms' }), lost = hits(ms, on).length;
  if (!on) return `Without it, every group of spikes hurts the coyote: ${lost} hearts lost in less than a second. ${slow}`;
  if (!ms) return `At ${value} the coyote is never safe: every group of spikes hurts it, and it loses ${lost} hearts. ${slow}`;
  if (lost > 1) return `Safe for ${value} after a hit. That is too short here: the coyote still loses ${lost} hearts. ${slow}`;
  return `Safe for ${value} after the first hit: the coyote loses only 1 heart.${ms > LONG ? ' But it stays safe long after the spikes.' : ''} ${slow}`;
}

/** Whether he is nearly gone, some ms after the hit. In the still, and when the play ends, he is there. */
export const faded = (since: number) => Math.floor(since / BLINK) % 2 === 1;
export const flashes = 1000 / (2 * BLINK * SLOW); // per second, as played

/** A full heart is black, and a lost one is an empty grey outline. */
const heart = (c: CanvasRenderingContext2D, x: number, y: number, r: number, full: boolean) =>
  drawHeart(c, x, y, r, { color: full ? INK : GREY, fill: full ? INK : '#fff' });

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => FIRST + END / 1000 + 0.1,
    rest: () => FIRST + END / 1000,
    say: framesText,
    draw(pen, u, value, on, moving) {
      const { c, W, H, px, small, label, ground, hero } = pen;
      const now = Math.min((u - FIRST) * 1000, END), k = small ? 1.2 : 1.5, y = H - (small ? 96 : 110);
      const x = (ms: number) => (small ? 64 + ms * 0.255 : 92 + ms * 0.35); // he runs at one speed, so time is also a place
      const hurt = hits(value, on).filter((t) => t <= now), last = hurt.at(-1);
      const safe = on && last !== undefined && now - last < value;

      for (let i = 0; i < HEARTS; i++) heart(c, W / 2 + (i - (HEARTS - 1) / 2) * 27 * k, 40, 10 * k, i < HEARTS - hurt.length);

      // Safe: a yellow edge around him. He blinks while it plays, but not for people who asked for less movement.
      c.save();
      if (safe && moving && !options.calm && faded(now - last)) c.globalAlpha = 0.12;
      else if (safe) drawHero(c, { x: x(now), y, vx: 300, vy: 0, on: true }, SUN, { t: u, scale: k, width: 9 });
      hero(x(now), y, 300, 0, true, INK, u, k);
      c.restore();
      for (const t of SPIKES) spikes(pen, x(t), y, 27 * k, 13 * k);
      ground(y);
      // What each hit takes, over the spikes that did it, and how long he is safe after it, under his path.
      for (const t of hurt) {
        label('−1', x(t) - 1, y - 58 * k, { align: 'right' });
        heart(c, x(t) + 13, y - 58 * k - 5 * px, 5 * k, true);
        if (on && value) markedPiece(pen, x(t), x(t + value), y + 24);
      }
      if (on && value && hurt.length) label(`safe for ${pageValue(value, { unit: 'ms' })}`, x(0), y + 40 + 14 * px);
    },
  });
