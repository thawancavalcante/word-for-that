import { bomb } from './lib/bomb';
import { outline, rays } from './lib/shapes';
import { clamp, INK, SUN, thickness, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const BOOM = 0.4; // seconds
export const FADE = 0.3;
// Fixed directions, so every replay and every screenshot looks the same.
const ANGLES = [0.6, 3.9, 2.2, 5.4, 1.1, 4.3, 2.9, 0.2, 3.5];

export const meta: DemoMeta = {
  alt: 'The coyote stands beside a bomb. When it explodes, the camera jolts and settles. A line below shows the shake fading.',
  replay: 'Set off the bomb',
  autoplay: false,
  stillWhenCalm: true,
};

/** How far the camera is from its place, t seconds after the explosion. */
export function offset(t: number, strength: number): [number, number] {
  if (t < 0 || t >= FADE) return [0, 0];
  const size = strength * (1 - t / FADE);
  const angle = ANGLES[Math.floor(t * 30) % ANGLES.length]!;
  return [Math.cos(angle) * size, Math.sin(angle) * size];
}

export function shakeText(px: number, on: boolean) {
  if (!on) return 'Without it, the camera stays still when the bomb explodes.';
  return px ? `The camera moves ${px} px at most and settles in 0.3\u00a0s.` : 'At 0 px the camera does not move.';
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 1.5,
    rest: () => BOOM - 0.01,
    say: shakeText,
    draw(pen, u, strength, on, moving) {
      const { c, W, H, px, small, line, label } = pen;
      const power = on ? strength : 0;
      const t = u - BOOM;
      const edge = 28 * px; // the strongest shake is 24 px, so the yellow frame always fits
      const frame = { x: edge, y: edge, w: W - 2 * edge, h: H - edge - 86 };
      const floor = frame.y + frame.h - 44;
      const bx = W * 0.62, by = floor - 8; // the bomb, and the middle of its explosion

      c.save();
      c.beginPath();
      c.rect(frame.x, frame.y, frame.w, frame.h);
      c.clip();
      if (moving) { const [dx, dy] = offset(t, power * px); c.translate(dx, dy); } // screen pixels, like the prompt says
      line([[-60, floor], [W + 60, floor]], INK);
      pen.hero(W * 0.3, floor, 0, 0, true, INK, 0, 1.7);
      if (t < 0) bomb(pen, bx, floor);
      else {
        const grow = 1 - Math.exp(-t * 14), fade = clamp(1 - (t - 0.25) / 0.6);
        c.globalAlpha = fade;
        for (let i = 0; i < 11; i++) {
          const a = Math.PI * (1 + i / 10), long = i % 2 ? 62 : 88;
          rays(pen, bx, by, [a], long * grow * 0.45, long * grow, INK, 3);
        }
        c.globalAlpha = 1;
      }
      c.restore();

      outline(pen, frame, INK, 1.4);
      if (!moving && power) {
        const d = power * px;
        c.strokeStyle = SUN; c.lineWidth = thickness(px, 2.6);
        c.strokeRect(frame.x + d, frame.y - d, frame.w, frame.h);
        label(`${strength} px`, frame.x + d + 10 * px, frame.y + 24 * px);
      }

      // The trace: one swing per direction change, fading to a flat line.
      const y = H - 42, x0 = frame.x + 56 * px, x1 = frame.x + frame.w, x = (s: number) => x0 + ((x1 - x0) * s) / 1.5;
      label('shake', frame.x, y + 5, { size: small ? 14 : 15 });
      const until = moving ? u : 1.5, points: [number, number][] = [[x(0), y]];
      for (let s = 0; s <= until; s += 1 / 120) {
        const k = s - BOOM, swing = k >= 0 && k < FADE ? Math.sin(k * 30 * Math.PI) * (1 - k / FADE) : 0;
        points.push([x(s), y - swing * power * 1.3]);
      }
      line(points, power ? SUN : INK, 2);
    },
  });
