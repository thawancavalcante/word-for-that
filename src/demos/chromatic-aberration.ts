import { outline, type Box } from './lib/shapes';
import { GREY, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { copyTo, scene, SPOT } from './lib/visual-effects';

const ZOOM = 2.4;

export const meta: DemoMeta = {
  alt: 'The coyote in front of hills, in black and white. Toward the corners, the black lines split into thin colored lines. Two close-ups compare the edge of the sun, near a corner, with the head of the coyote, in the middle, which stays almost black and white.',
};

/** How much bigger than the blue picture the red one is, so that they are `gap` apart in the corners of a frame. */
export const growth = (gap: number, { w, h }: Box) => gap / (Math.hypot(w, h) / 2);

export function layout(W: number, H: number, small: boolean) {
  const side = small ? 78 : 96, y = H - 12 - side, shot = (x: number): Box => ({ x, y, w: side, h: side });
  const p: Box = { x: 20, y: 12, w: W - 40, h: y - 24 }, k = p.h / 110, spot = side / ZOOM;
  const around = (x: number, y: number): Box => ({ x: x - spot / 2, y: y - spot / 2, w: spot, h: spot });
  return {
    picture: p,
    corner: { shot: shot(20), spot: around(p.x + 0.77 * p.w + 0.11 * p.h, p.y + 0.16 * p.h) }, // the edge of the sun that is nearest to the corner
    middle: { shot: shot(W / 2 + 10), spot: around(p.x + SPOT.x * p.w + 8 * k, p.y + SPOT.y * p.h - 34 * k) }, // the head
  };
}

export function aberrationText(value: number, on: boolean) {
  if (!on) return 'Without it, every line is black, in the corners and in the middle.';
  if (!value) return 'At 0 px, every line is black, in the corners and in the middle.';
  if (value >= 10) return `The colors are ${value} px apart in the corners. The lines fall apart, and the picture is hard to look at.`;
  return `The colors are ${value} px apart in the corners and less toward the middle, so the coyote stays almost clean.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const whole = document.createElement('canvas'), tint = document.createElement('canvas');
  return timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: aberrationText,
    draw(pen, _, value, on) {
      const { c, W, H, px, small, label } = pen, { picture: at, corner, middle } = layout(W, H, small);
      const more = growth(value * px, at), k = c.getTransform().a, mx = at.x + at.w / 2, my = at.y + at.h / 2;
      /** Takes the picture apart into its red, green and blue, and adds them up again in different sizes. None is smaller than the frame. */
      const split = () => {
        copyTo(whole, c.canvas);
        c.save();
        c.fillStyle = '#000';
        c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = 'lighter';
        for (const [color, size] of [['#f00', 1 + more], ['#0f0', 1 + more / 2], ['#00f', 1]] as const) {
          copyTo(tint, whole);
          const t = tint.getContext('2d')!;
          t.globalCompositeOperation = 'multiply';
          t.fillStyle = color;
          t.fillRect(0, 0, tint.width, tint.height);
          c.save();
          c.translate(mx, my); c.scale(size, size); c.translate(-mx, -my);
          c.drawImage(tint, 0, 0, tint.width / k, tint.height / k);
          c.restore();
        }
        c.restore();
      };
      scene(pen, at, (draw, layer) => { draw(); if (on && value && layer === 'coyote') split(); });
      copyTo(whole, c.canvas); // the finished picture, for the close-ups
      for (const { shot, spot } of [corner, middle]) c.drawImage(whole, spot.x * k, spot.y * k, spot.w * k, spot.h * k, shot.x, shot.y, shot.w, shot.h);
      for (const { shot, spot } of [corner, middle]) for (const [at, width] of [[shot, 3], [spot, 2]] as const) outline(pen, at, on && value && shot === corner.shot ? SUN : GREY, width);
      for (const [{ shot }, words] of [[corner, ['near a', 'corner']], [middle, ['in the', 'middle']]] as const)
        words.forEach((word, i) => label(word, shot.x + shot.w + 12, shot.y + shot.h / 2 + (i ? 14 : -4) * px));
    },
  });
};
