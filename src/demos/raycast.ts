import { pageValue } from '../lib/prompt';
import { drawEnemy } from './lib/game-dev';
import { box, dot, rays, type Box } from './lib/shapes';
import { clamp, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

// Lengths are for the big drawing. The small one is the same picture, smaller.
const GROUND = 330, LEDGE = 235; // the ground, and the higher ground behind the wall
const CLIFF = 388; // where the higher ground starts
const FROM = { x: 134, y: 288 }; // the line starts in front of his nose, so it does not hit him
const WIDTH = 640;
const HERO = 1.5, ENEMY = 1.7; // scales
const ENEMY_X = 458;
const SECONDS = 0.8; // until the line is as long as it gets

type Thing = Box & { name: string };
/** What the line can hit. */
export const THINGS: Thing[] = [
  { name: 'enemy', x: ENEMY_X - 13 * ENEMY, y: LEDGE - 28 * ENEMY, w: 26 * ENEMY, h: 28 * ENEMY }, // inside its round shape, so a line that only passes near it is no hit
  { name: 'ground', x: CLIFF, y: LEDGE, w: WIDTH - CLIFF, h: 400 - LEDGE },
  { name: 'wall', x: 320, y: 193, w: 30, h: GROUND - 193 },
  { name: 'ceiling', x: 470, y: 0, w: WIDTH - 470, h: 110 },
];

/** Where a line at this angle enters each thing on its way, the closest one first. */
export function hitsOf(degrees: number, things = THINGS) {
  const dx = Math.cos((degrees * Math.PI) / 180), dy = -Math.sin((degrees * Math.PI) / 180);
  const list: { name: string; far: number; x: number; y: number }[] = [];
  for (const { name, x, y, w, h } of things) {
    const [left, right] = [(x - FROM.x) / dx, (x + w - FROM.x) / dx];
    const [low, high] = [(y + h - FROM.y) / dy, (y - FROM.y) / dy];
    const far = Math.max(left, low, 0);
    if (far <= Math.min(right, high)) list.push({ name, far, x: FROM.x + dx * far, y: FROM.y + dy * far });
  }
  return list.sort((a, b) => a.far - b.far);
}

export const meta: DemoMeta = {
  alt: 'A straight line starts at the coyote. With a raycast it stops at the first thing it hits, a wall, and the place is marked. Without it, the line goes on through the wall and everything else.',
  replay: 'Replay',
  toggle: 'Raycast',
};

export function raycastText(degrees: number, on: boolean) {
  const value = pageValue(degrees, { unit: '°' }), secret = 'In a real game, nobody sees this line.';
  if (!on) return 'Without it, nothing stops the line, and the game does not know what comes first.';
  const [first, next] = hitsOf(degrees);
  if (!first) return `At ${value}, the line hits nothing. The game knows that the way is free. ${secret}`;
  const behind = next ? ` The ${next.name} behind it does not count.` : '';
  return `At ${value}, the first thing that the line hits is the ${first.name}.${behind} ${secret}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS + 0.35,
    rest: () => SECONDS + 0.3,
    say: raycastText,
    draw(pen, u, value, on) {
      const { W, H, px, line, label, hero } = pen;
      const s = W / WIDTH, down = H - 400 * s - (H - 400 * s) * 0.35; // the small drawing is a little taller
      const x = (a: number) => a * s, y = (b: number) => b * s + down;
      const angle = (value * Math.PI) / 180, first = on ? hitsOf(value)[0] : undefined;
      const whole = 720, far = Math.min(first?.far ?? whole, whole * clamp(u / SECONDS));
      const tip: [number, number] = [x(FROM.x + Math.cos(angle) * far), y(FROM.y - Math.sin(angle) * far)];

      line([[0, y(GROUND)], [x(CLIFF), y(GROUND)], [x(CLIFF), y(LEDGE)], [W, y(LEDGE)]], INK);
      for (const { name, x: a, y: b, w, h } of THINGS) {
        if (name === 'enemy' || name === 'ground') continue;
        const top = name === 'ceiling' ? -5 : y(b); // it goes on above the figure
        box(pen, { x: x(a), y: top, w: w * s + (name === 'ceiling' ? 5 : 0), h: y(b + h) - top }, '#fff', INK, 2.4);
      }
      drawEnemy(pen, x(ENEMY_X), y(LEDGE), ENEMY * s);
      const under = 12 + 13 * px;
      label('wall', x(335), y(GROUND) + under, { align: 'center' });
      label('enemy', x(ENEMY_X), y(LEDGE) + under, { align: 'center' });
      label('ceiling', x(560), y(66) + 5 * px, { align: 'center' });

      hero(x(90), y(GROUND), 0, 0, true, INK, 0, HERO * s);
      if (far > 0) line([[x(FROM.x), y(FROM.y)], tip], on ? SUN : INK, on ? 4 : 2.4);
      if (first && far === first.far) { // the place that the line reports
        const back = Math.PI - angle;
        rays(pen, ...tip, [-1, -0.5, 0.5, 1].map((a) => back + a), 13 * s + 3, 24 * s + 5, INK, 2.5);
        dot(pen, ...tip, 5 * s + 2, INK);
      }
    },
  });
