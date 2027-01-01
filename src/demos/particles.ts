import { bomb } from './lib/bomb';
import { dot, rays } from './lib/shapes';
import { INK, SUN, ZONE, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const BOOM = 0.25; // seconds until the bomb explodes
export const LIFE = 0.8; // seconds until the last spark is gone, as in the prompt
const TAIL = 0.07; // seconds of its path that each spark trails behind it
const FLASH = 0.3; // seconds the flat picture stays

export const meta: DemoMeta = {
  alt: 'A bomb explodes. Many small sparks fly out of it, fall, shrink and disappear.',
  replay: 'Replay',
};

/** The same number from 0 to 1 every time, for spark i and trait k. */
const chance = (i: number, k: number) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

interface Spark { x: number; y: number; r: number }

/**
 * Spark i, t seconds after the explosion, or null when it is gone. x goes from -1 to 1 and y from 0 (the bomb) up to 1.
 * It depends only on i, so a new number of sparks never moves the old ones.
 */
export function spark(i: number, t: number): Spark | null {
  const life = LIFE * (1 - 0.2 * chance(i, 1));
  if (t < 0 || t >= life) return null;
  // Steps of these two sizes keep any number of sparks spread over the whole burst. A little chance hides the pattern.
  const turn = (0.5 + i * 0.7548777 + 0.05 * chance(i, 2)) % 1;
  const angle = Math.PI * (0.05 + 0.9 * turn);
  const speed = Math.sqrt(0.08 + 0.92 * ((0.5 + i * 0.5698403 + 0.05 * chance(i, 3)) % 1));
  const out = 1.04 * (1 - Math.exp(-4 * t)) * speed;
  return {
    x: Math.cos(angle) * out,
    y: Math.sin(angle) * out * 1.35 - t * t,
    r: (4.5 + 4 * chance(i, 4)) * (1 - (t / life) ** 2),
  };
}

export function particlesText(count: number, on: boolean) {
  if (!on) return 'Without them, the explosion is one flat picture that pops up and is gone. Shown 3 times slower.';
  return `${count} sparks fly out, fall, shrink and disappear in ${LIFE}\u00a0s. Shown 3 times slower.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 3,
    length: () => BOOM + LIFE + 0.05,
    rest: (_, on) => BOOM + (on ? LIFE / 2 : FLASH / 2),
    say: particlesText,
    draw(pen, u, count, on) {
      const { c, W, H, px, line, label, ground } = pen;
      const floor = H - 40 - 22 * px, x = W / 2, t = u - BOOM;
      ground(floor);
      if (on || t < 0 || t >= FLASH) {
        c.globalAlpha = t < 0 ? 1 : 0.2; // after the explosion, only a faint copy shows where it was
        bomb(pen, x, floor);
        c.globalAlpha = 1;
      }
      if (t < 0) { // the end of the fuse burns
        rays(pen, x + 27, floor - 72, [-1.2, -0.4, 0.4, 1.2], 4, 9, INK, 1.6);
        return;
      }
      const note = floor + 12 + 20 * px;
      if (on) {
        const wide = W / 2 - 30, high = floor - 50;
        const place = (s: Spark): [number, number] => [x + s.x * wide, Math.min(floor - 24 - s.y * high, floor - s.r - 1)];
        const alive = Array.from({ length: count }, (_, i) => ({ i, now: spark(i, t) })).filter((s) => s.now !== null);
        for (const { i, now } of alive) line([place(spark(i, Math.max(0, t - TAIL))!), place(now!)], ZONE, now!.r);
        for (const { now } of alive) dot(pen, ...place(now!), now!.r, SUN);
        label(`${count} particles`, x, note, { align: 'center' });
        return;
      }
      if (t >= FLASH) return;
      const y = floor / 2 + 6, points = 13;
      c.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (Math.PI * i) / points - Math.PI / 2, r = i % 2 ? 0.62 : i % 4 ? 0.86 : 1;
        c.lineTo(x + Math.cos(a) * r * (floor * 0.62), y + Math.sin(a) * r * (floor / 2 - 14));
      }
      c.closePath();
      c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
      label('BOOM', x, y + 17, { size: 48 / px, align: 'center' });
      label('1 flat picture', x, note, { align: 'center' });
    },
  });
