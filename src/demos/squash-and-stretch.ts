import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 1.5; // how many times slower than real life it plays
const BOUNCE = 0.9; // seconds per bounce
const STILL = 9; // a time above 5 means the still with two balls
const MARKS = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]; // where the ball leaves a grey copy

export const meta: DemoMeta = {
  alt: 'A ball bounces across the figure. It flattens when it lands and gets longer when it moves fast.',
  replay: 'Replay',
};

/** Height (0 to 1) and vertical scale of the ball at bounce q. A whole number is a landing. The width is 1 / s, so the area stays the same. */
export function pose(q: number, amount: number) {
  const h = Math.abs(Math.sin(q * Math.PI));
  const fast = Math.abs(Math.cos(q * Math.PI));
  const s = h < 0.16 ? 1 - amount * (1 - h / 0.16) : 1 + amount * 0.8 * fast * clamp((h - 0.16) * 3);
  return { h, s };
}

/** Where the path starts and ends, from each side: far enough in for the flattened ball to fit whole. */
export const inset = (W: number, r: number, amount: number) => Math.max(W * 0.12, r / (1 - amount) + 8);

export function squashText(value: number, on: boolean) {
  if (!on) return `Without it, the shape never changes, so it feels like a stone. Shown ${SLOW} times slower.`;
  return `Flattens by ${value}% on landing and gets longer when it moves fast. The volume stays the same. Shown ${SLOW} times slower.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => 1.8,
    rest: () => STILL,
    say: squashText,
    draw({ c, W, H, px, small, label, ground }, u, value, on) {
      const still = u > 5;
      const y = H - 60, r = small ? 32 : 42, top = y - r * 2.9;
      const amount = on ? value / 100 : 0, side = inset(W, r, amount), color = on ? SUN : INK;
      const at = (q: number) => {
        const { h, s } = pose(q, amount);
        const rise = Math.PI * Math.cos(q * Math.PI) * Math.sign(Math.sin(q * Math.PI) || 1) * top;
        return { x: mix(side, W - side, q / 2), h: h * top, s, tilt: Math.atan((W / 2 - side) / (rise || 1e-6)) };
      };
      const ball = ({ x, h, s, tilt }: ReturnType<typeof at>, color: string, alpha = 1) => {
        c.save();
        c.globalAlpha = alpha;
        c.translate(x, y - h - r * s);
        if (s > 1) c.rotate(tilt); // stretched along the path
        c.scale(1 / s, s);
        c.beginPath();
        c.arc(0, 0, r, 0, 7);
        c.fillStyle = color;
        c.fill();
        c.restore();
      };

      ground(y);
      for (const q of MARKS) if (still ? q !== 1 && q !== 1.75 : q <= u / BOUNCE) ball(at(q), INK, 0.16);
      const now = at(still ? 1 : clamp(u / BOUNCE, 0, 2));
      ball(now, color);
      if (!still) return;
      const flying = at(1.75);
      ball(flying, color);
      label(on ? 'squash' : 'same shape', now.x, y - r * 2.3, { align: 'center' });
      if (!on) return;
      // Beside the ball. A narrow figure has no room there, so the label goes below its lower right side.
      if (small) label('stretch', flying.x + 84, y - flying.h + 13 * px, { align: 'right' });
      else label('stretch', flying.x + r + 10, y - flying.h - r * flying.s + 5);
    },
  });
