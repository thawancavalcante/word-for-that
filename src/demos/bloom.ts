import { dot } from './lib/shapes';
import { timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { DIM, NIGHT, nightHero, PALE } from './lib/visual-effects';

const BULB = 17; // radius of the lamp

export const meta: DemoMeta = {
  alt: 'The coyote stands under a street lamp at night. Soft light spreads from the lamp over the dark around it.',
};

/** Where the lamp, the ground and the coyote's eye are. */
export function scene(W: number, H: number, px: number) {
  const top = 20, bottom = H - 24 - 20 * px, floor = bottom - 34;
  const lamp = { x: W * 0.52, y: top + (floor - top) * 0.36 };
  return { top, bottom, floor, lamp, eye: floor - 53 };
}

/** How far the light reaches from the edge of the lamp. 1 is the distance to the coyote's eye, so a strength looks the same in every size of the figure. */
export const reach = (strength: number) => (strength > 0 ? 0.25 + 0.023 * strength : 0);

/** How strong the light is, from 0 to 1, at a distance from the edge of the lamp. 1 is the coyote's eye. */
export function light(strength: number, distance: number) {
  const k = strength / 100, far = reach(strength);
  return distance >= far ? 0 : (0.35 + 0.6 * k) * (1 - distance / far) ** (2.4 - 0.9 * k);
}

/** True when a good part of the light still reaches the coyote. */
export const washes = (strength: number) => light(strength, 1) >= 0.25;

export function bloomText(value: number, on: boolean) {
  if (!on) return 'Without it, the light stops at the edge of the lamp, so the lamp looks like a white sticker.';
  if (!value) return 'At 0%, no light spreads: the lamp has a hard edge, like a white sticker.';
  if (washes(value)) return `At ${value}%, the light is so strong that it washes over everything near the lamp.`;
  return `At ${value}%, a soft light spreads around the lamp. Nothing else shines.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: bloomText,
    draw(pen, _, value, on) {
      const { c, W, H, px, line, label } = pen;
      const { top: edge, bottom, floor, lamp, eye } = scene(W, H, px);
      const post = lamp.x - 74, rim = lamp.y - 6; // the bulb hangs below the rim of the shade
      const path = (color: string, draw: () => void, fill?: string) => {
        c.beginPath();
        draw();
        c.lineWidth = 2; c.lineJoin = 'round'; c.strokeStyle = color;
        if (fill) { c.fillStyle = fill; c.fill(); }
        c.stroke();
      };
      c.save();
      c.beginPath();
      c.rect(edge, edge, W - 2 * edge, bottom - edge);
      c.clip();
      c.fillStyle = NIGHT;
      c.fillRect(0, 0, W, H);

      for (const [x, y, r] of [[0.1, 0.16, 1.6], [0.2, 0.34, 1.2], [0.31, 0.1, 1.4], [0.68, 0.09, 1.3], [0.8, 0.2, 1.7], [0.92, 0.1, 1.3]] as const) dot(pen, W * x, edge + (floor - edge) * y, r, DIM);
      // A house behind the lamp, and the ground.
      const hx = W * 0.7, hy = floor - 92, hw = W * 0.2;
      path(DIM, () => { c.rect(hx, hy, hw, 92); }, NIGHT);
      path(DIM, () => { c.moveTo(hx - 14, hy); c.lineTo(hx + hw / 2, hy - 48); c.lineTo(hx + hw + 14, hy); c.closePath(); }, NIGHT);
      path(DIM, () => { c.rect(hx + hw * 0.56, floor - 52, 26, 52); });
      path(DIM, () => { c.rect(hx + hw * 0.16, floor - 62, 24, 24); });
      line([[0, floor], [W, floor]], PALE);
      // The post, its arm and the shade over the lamp.
      path(PALE, () => { c.rect(post - 4, lamp.y - 8, 8, floor - lamp.y + 8); }, NIGHT);
      path(PALE, () => { c.rect(post - 11, floor - 14, 22, 14); }, NIGHT);
      path(PALE, () => { c.moveTo(post, lamp.y - 8); c.quadraticCurveTo(post, lamp.y - 44, lamp.x - 20, lamp.y - 42); c.quadraticCurveTo(lamp.x, lamp.y - 42, lamp.x, lamp.y - 26); });
      nightHero(c, lamp.x + 6, floor, 1.7);

      path(PALE, () => { c.moveTo(lamp.x - 24, rim); c.quadraticCurveTo(lamp.x - 20, lamp.y - 27, lamp.x, lamp.y - 27); c.quadraticCurveTo(lamp.x + 20, lamp.y - 27, lamp.x + 24, rim); c.closePath(); }, NIGHT);

      const unit = eye - lamp.y - BULB, far = on ? reach(value) * unit : 0;
      if (far) {
        const g = c.createRadialGradient(lamp.x, lamp.y, BULB, lamp.x, lamp.y, BULB + far);
        for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgb(255 198 41/${light(value, (reach(value) * i) / 12).toFixed(3)})`);
        c.globalCompositeOperation = 'screen';
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = 'source-over';
      }
      c.fillStyle = '#f6f6f6';
      c.beginPath(); c.arc(lamp.x, lamp.y, BULB, Math.asin((rim + 1 - lamp.y) / BULB), Math.PI - Math.asin((rim + 1 - lamp.y) / BULB)); c.fill();
      c.restore();
      label(far ? 'light spills over the lamp’s edge' : 'the light stops at the lamp’s edge', W / 2, bottom + 4 + 18 * px, { align: 'center' });
    },
  });
