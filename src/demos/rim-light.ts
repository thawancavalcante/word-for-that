import { dot } from './lib/shapes';
import { drawHero, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { DIM, NIGHT, nightHero } from './lib/visual-effects';

const UNLIT = '#474747'; // his lines: a little lighter than the night, so that a small picture still shows the whole coyote

export const meta: DemoMeta = {
  alt: 'A dark coyote at night, with the moon behind it on the left. A bright edge on the side of the moon, along the coyote’s ears, back and tail, separates it from the dark.',
};

/** The bright edge: how wide, in units of the coyote's own drawing, and how strong, from 0 to 1. */
export const edge = (value: number) => (value ? { wide: 0.5 + value * 0.019, strong: 0.5 + value * 0.005 } : { wide: 0, strong: 0 });

export function rimText(value: number, on: boolean) {
  const lost = 'the dark coyote melts into the dark background.';
  if (!on) return `Without it, ${lost}`;
  if (!value) return `At 0%, ${lost}`;
  if (value <= 20) return `At ${value}%, the bright edge is so weak that the coyote is still hard to see.`;
  if (value >= 80) return `At ${value}%, the edge is so bright that you see it before you see the coyote.`;
  return `At ${value}%, the moon behind the coyote lights the edge of its back, so it stands out from the dark.`;
}

/** The part of his shape that is left when the same shape, moved away from the light, is cut out of it. */
function rim({ c }: Pen, x: number, y: number, scale: number, value: number) {
  const { wide, strong } = edge(value), dots = c.getTransform().a, half = 30 * scale, high = 52 * scale;
  const paper = document.createElement('canvas');
  paper.width = Math.ceil(half * 2 * dots);
  paper.height = Math.ceil(high * dots);
  const p = paper.getContext('2d')!;
  p.scale(dots, dots);
  const shape = (away: number) => drawHero(p, { x: half + away * 0.8, y: high - 2 + away * 0.6, vx: 0, vy: 0, on: true }, '#000', { scale });
  // His shape has more than one part, so the moved one is put together before it is cut out.
  const moved = document.createElement('canvas');
  moved.width = paper.width; moved.height = paper.height;
  shape(wide * scale);
  moved.getContext('2d')!.drawImage(paper, 0, 0);
  p.clearRect(0, 0, half * 2, high);
  shape(0);
  p.resetTransform();
  p.globalCompositeOperation = 'destination-out';
  p.drawImage(moved, 0, 0);
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = SUN;
  p.fillRect(0, 0, paper.width, paper.height);
  // Only his ears, back and tail: on the legs, the belly and the snout, loose bits would be left.
  c.save();
  c.beginPath();
  c.rect(x - half, y - high, half + 14 * scale, high - 13 * scale);
  c.clip();
  c.globalAlpha = strong;
  c.drawImage(paper, x - half, y - high + 2, half * 2, high);
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: rimText,
    draw(pen, _, value, on) {
      const { c, W, H, line } = pen, w = W - 40, h = H - 40, floor = 20 + h * 0.86, scale = h / 72;
      c.beginPath();
      c.rect(20, 20, w, h);
      c.clip();
      c.fillStyle = NIGHT;
      c.fillRect(0, 0, W, H);
      dot(pen, 20 + w * 0.17, 20 + h * 0.21, h * 0.09, '#f6f6f6');
      for (const [x, y, r] of [[0.06, 0.45, 1.4], [0.36, 0.1, 1.5], [0.62, 0.07, 1.3], [0.78, 0.24, 1.7], [0.93, 0.12, 1.4]] as const) dot(pen, 20 + w * x, 20 + h * y, r, DIM);
      line([[0, floor], [W, floor]], DIM);
      nightHero(c, W * 0.52, floor, scale, UNLIT);
      if (on && value) rim(pen, W * 0.52, floor, scale, value);
    },
  });
