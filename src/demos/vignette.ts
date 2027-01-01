import type { Box } from './lib/shapes';
import { clamp, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { scene } from './lib/visual-effects';

const CLEAR = 0.4; // the part of the way to the corner that stays as it is
const TALL = 44; // height of the curve under the picture at 100%

export const meta: DemoMeta = {
  alt: 'A picture of the coyote in front of hills. The corners get darker and the middle stays bright. A curve below shows how dark it gets from corner to corner.',
};

/** How much light is lost, from 0 to 1. `away` is the distance from the middle: 1 is a corner. */
export function darkness(value: number, away: number) {
  const k = clamp((away - CLEAR) / (1 - CLEAR));
  return (value / 100) * k * k * (3 - 2 * k);
}

/** The picture and the line of the curve below it. */
export function layout(W: number, H: number, px: number) {
  const low = H - 12 - 17 * px;
  return { low, picture: { x: 20, y: 12, w: W - 40, h: low - TALL - 28 } satisfies Box };
}

export const tooDark = (value: number) => value >= 80;

export function vignetteText(value: number, on: boolean) {
  if (!on) return 'Without it, the corners are as bright as the middle, so nothing leads the eye to the coyote.';
  if (!value) return 'At 0%, the corners are as bright as the middle, so nothing leads the eye to the coyote.';
  if (tooDark(value)) return `The corners are ${value}% darker, so what is there is hard to see.`;
  return `The corners are ${value}% darker. The middle stays as it was, so the eye goes to the coyote.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: vignetteText,
    draw(pen, _, value, on) {
      const { c, W, H, px, line, label } = pen;
      const { low, picture: at } = layout(W, H, px), strength = on ? value : 0;
      const darken = () => {
        c.save();
        c.translate(at.x + at.w / 2, at.y + at.h / 2);
        c.scale(at.w / Math.SQRT2, at.h / Math.SQRT2); // now every corner is 1 away from the middle
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        for (let i = 0; i <= 20; i++) g.addColorStop(i / 20, `rgb(0 0 0/${darkness(strength, i / 20).toFixed(3)})`);
        c.fillStyle = g;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      };
      scene(pen, at, (draw, layer) => { draw(); if (strength && layer === 'coyote') darken(); });
      if (strength) {
        // The same rule along the line from one corner to the other.
        c.beginPath();
        c.moveTo(at.x, low);
        for (let i = 0; i <= 80; i++) c.lineTo(at.x + (at.w * i) / 80, low - TALL * darkness(strength, Math.abs(i / 40 - 1)));
        c.lineTo(at.x + at.w, low);
        c.fillStyle = SUN;
        c.fill();
      }
      line([[at.x, low], [at.x + at.w, low]], INK);
      label('how dark', W / 2, low - 14, { align: 'center' });
      label('corner', at.x, H - 10);
      label('middle', W / 2, H - 10, { align: 'center' });
      label('corner', at.x + at.w, H - 10, { align: 'right' });
    },
  });
