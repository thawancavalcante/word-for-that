import { dot, ring } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

/** Steps of difficulty above level 1. Levels 4 and 8 are the big ones, so 5 and 9 go one step back. */
const STEPS = [0, 1, 2, 3, 2, 3, 4, 5, 4, 5];
export const LEVELS = STEPS.length;
/**
 * The good zone: how hard a level can be for the skill the player has by then. The control does not change it.
 * Skill grows fast at first and slower later. The numbers are chosen so that 5% to 15% stay inside for all ten levels,
 * and no level that matters is drawn close to a border.
 */
const LEARNED = 0.215, SPEED = 6, BELOW = 0.06, ZONE_SIZE = 0.68;
const PACE = 0.3; // seconds per level

export const meta: DemoMeta = {
  alt: 'Ten levels from left to right. The line of the challenge climbs between two dashed borders, too hard and too easy, and the coyote walks along it.',
  replay: 'Replay',
};

/** How hard a level is, as a logarithm: the same percentage always adds the same amount. The drawing squeezes it, see layout. i counts from 0 and can be between two levels. */
export function challenge(i: number, value: number, on: boolean) {
  const a = Math.floor(clamp(i, 0, LEVELS - 1)), b = Math.min(a + 1, LEVELS - 1);
  return mix(STEPS[a]!, STEPS[b]!, clamp(i, 0, LEVELS - 1) - a) * Math.log(1 + (on ? value : 0) / 100);
}

/** The two borders at a level, on the same scale. */
export function borders(i: number) {
  const skill = (LEARNED * (1 - Math.exp(-i / SPEED))) / (1 - Math.exp(-(LEVELS - 1) / SPEED));
  return { hard: skill - BELOW + ZONE_SIZE, easy: skill - BELOW };
}

/** The side of the borders a level is on, or nothing when it is between them. */
export function side(i: number, value: number, on: boolean): 'too hard' | 'too easy' | undefined {
  const y = challenge(i, value, on), { hard, easy } = borders(i);
  return y > hard ? 'too hard' : y < easy ? 'too easy' : undefined;
}

/** The first level outside the borders, and if all the later ones are outside too. Nothing when all ten are inside. */
export function leaves(value: number, on: boolean) {
  const sides = STEPS.map((_, i) => side(i, value, on));
  const first = sides.findIndex(Boolean);
  if (first < 0) return;
  return { level: first + 1, side: sides[first]!, forGood: sides.slice(first).every((s) => s === sides[first]) };
}

export function curveText(value: number, on: boolean) {
  const out = leaves(value, on);
  const end = !out ? 'No level is too hard or too easy.'
    : `${out.forGood ? `From level ${out.level} on, the game` : `Level ${out.level}`} is ${out.side}, and players ${out.side === 'too hard' ? 'give up' : 'get bored'}.`;
  if (!on) return `Without it, every level is equally hard. ${end}`;
  if (!value) return `At 0% every level is equally hard. ${end}`;
  return `Levels get ${value}% harder, with an easier one after each big one. ${end}`;
}

const EDGE = 0.25; // the axis starts this part of a level before level 1
const squeeze = (h: number) => Math.log1p(3 * h); // hard levels closer together, so that 30% fits and the low ones have room
const LOW = squeeze(borders(-EDGE).easy), TOP = squeeze(challenge(7, 30, true)); // the lowest and highest things drawn
export const DOT = 4.5;

/** Where levels and difficulties are drawn. */
export function layout(W: number, H: number, px: number, small: boolean) {
  const floor = H - 24 - 14.5 * px, x0 = 34 + 36 * px;
  const x = (i: number) => mix(x0, W - 46, i / (LEVELS - 1));
  const y = (h: number) => mix(floor - 8, 16, (squeeze(h) - LOW) / (TOP - LOW));
  const text = small ? 14 : 15;
  const easyLabel = floor - 5 - 0.22 * text * px; // the tail of the y stays clear of the axis
  return { floor, x, y, left: x(-EDGE), right: W - 12, hero: small ? 0.85 : 1, text, easyLabel };
}

/** Where the coyote stops: too hard, he gives up there. Otherwise he walks on to the last level, bored or not. */
export function stop(value: number, on: boolean) {
  const out = leaves(value, on);
  return out?.side === 'too hard' ? out.level - 1 : LEVELS - 1;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (value: number, on: boolean) => stop(value, on) * PACE + 0.4;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: curveText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label, hero } = pen;
      const { floor, x, y, left, right, hero: scale, text, easyLabel } = layout(W, H, px, small);
      const size = small ? 12 : 13;
      const edge = (side: 'hard' | 'easy') => Array.from({ length: 41 }, (_, n): [number, number] => {
        const at = mix(left, right, n / 40);
        return [at, y(borders((at - x(0)) / (x(1) - x(0)))[side])];
      });

      c.beginPath();
      [...edge('hard'), ...edge('easy').reverse()].forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
      c.fillStyle = 'rgb(20 20 20/.06)';
      c.fill();
      line(edge('hard'), INK, 1.6, [7, 7]);
      line(edge('easy'), INK, 1.6, [7, 7]);
      line([[left, 14], [left, floor], [right, floor]], INK, 2);
      label('too hard', left + 14, 12 + 0.72 * text * px, { size: text });
      label('too easy', right, easyLabel, { size: text, align: 'right' });

      const at = clamp(u / PACE, 0, stop(value, on));
      const spot = (i: number): [number, number] => [x(i), y(challenge(i, value, on))];
      const color = on && value ? SUN : INK;
      line(STEPS.map((_, i) => spot(i)), color, 3.4);
      STEPS.forEach((_, i) => dot(pen, ...spot(i), DOT, color));

      const base = floor + 10 + 11 * px, out = leaves(value, on);
      label('level', 8, base, { size });
      STEPS.forEach((_, i) => label(`${i + 1}`, x(i), base, { size, align: 'center' }));
      if (out && at >= out.level - 1) { // the level the text names
        ring(pen, x(out.level - 1), base - size * px * 0.35, size * px * 0.85, INK, 1.6);
      }
      const [hx, hy] = spot(at);
      hero(hx, hy - 1, at === stop(value, on) ? 0 : 200, 0, true, INK, u * 0.7, scale);
    },
  });
};
