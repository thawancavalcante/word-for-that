import { pageValue } from '../lib/prompt';
import { box, dot, ring, type Box } from './lib/shapes';
import { blurred, glide, GREY, INK, LIGHT_GREY, mix, SUN, timeline, type Pen } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const WORDS = ['Desert walk', 'Starts at 6 pm', 'Bring water'];
const WALK = 2.6, END = 2.9; // seconds
const LIKE_CSS = 1.23; // so that a blur of 25 px looks like 25 px of blur in a web page
const MILK = 0.3; // how white the glass is, 0 to 1

export const meta: DemoMeta = {
  alt: 'A panel with words lies over a picture of the coyote in the desert. What is behind the panel shows through it, soft and blurred. The coyote’s head is outside the panel, and sharp.',
  replay: 'Replay',
  toggle: 'Glassmorphism',
};

export function glassText(value: number, on: boolean) {
  const blur = pageValue(value, { unit: 'px' });
  if (!on) return 'Without it, the panel is solid and hides everything behind it.';
  if (!value) return `With ${blur} of blur, you see through the panel, but the shapes behind it run through the words.`;
  if (value < 10) return `With ${blur} of blur, the shapes behind the panel are still clear enough to disturb the words.`;
  if (value >= 45) return `With ${blur} of blur, the shapes melt together, and the panel looks almost plain gray.`;
  if (value >= 30) return `With ${blur} of blur, only soft light and dark show through the panel, and the words are easy to read.`;
  return `With ${blur} of blur, soft shapes show through the panel, and the words are easy to read.`;
}

/** The picture behind the panel: a sun, hills, two cactuses and the coyote. */
function desert(pen: Pen, { x, y, w, h }: Box, ground: number, walker: number, scale: number, u: number) {
  const { c, line, hero } = pen, X = (k: number) => x + w * k, Y = (k: number) => y + h * k;
  box(pen, { x, y, w, h }, LIGHT_GREY);
  dot(pen, X(0.3), Y(0.2), h * 0.17, '#fff');
  ring(pen, X(0.3), Y(0.2), h * 0.17, INK);
  c.beginPath();
  c.moveTo(X(-0.1), Y(0.7));
  c.quadraticCurveTo(X(0.12), Y(0.25), X(0.36), Y(0.62));
  c.quadraticCurveTo(X(0.66), Y(0.1), X(1.1), Y(0.7));
  c.lineTo(X(1.1), Y(1)); c.lineTo(X(-0.1), Y(1)); c.closePath();
  c.fillStyle = GREY; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  box(pen, { x: X(-0.1), y: ground, w: w * 1.2, h: h }, '#fff', INK);
  for (const [k, top] of [[0.1, 0.5], [0.44, 0.3]] as const) {
    const cx = X(k), cy = Y(top), arm = w * 0.055;
    line([[cx, ground], [cx, cy]], INK, 11);
    line([[cx, cy + h * 0.22], [cx - arm, cy + h * 0.22], [cx - arm, cy + h * 0.1]], INK, 8);
    line([[cx, cy + h * 0.28], [cx + arm, cy + h * 0.28], [cx + arm, cy + h * 0.14]], INK, 8);
  }
  hero(walker, ground, u < WALK ? 60 : 0, 0, true, INK, u * 0.5, scale);
}

export const create: DemoModule['create'] = (canvas, options) => {
  const paper = document.createElement('canvas');
  return timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: glassText,
    draw(pen, u, value, on) {
      const { c, W, H, px, label } = pen, size = readable(px, 16, 24), unit = size * px;
      const photo = { x: 20, y: 12, w: W - 40, h: H - 24 }, ground = H - 50, scale = pen.small ? 3 : 3.8;
      const wide = Math.max(...WORDS.map((text) => textWidth(pen, text, size))) + unit * 1.8, top = photo.y + photo.h * 0.13;
      const panel = { x: W * 0.4 - wide / 2, y: top, w: wide, h: ground - 24 - top };
      const glass = on && value > 0, walker = mix(photo.x - scale * 30, panel.x + wide, glide(u, 0, WALK));
      const behind = () => desert(pen, photo, ground, walker, scale, u);
      const soft = glass && blurred(pen, paper, photo, value * px * LIKE_CSS, behind);

      c.save();
      c.beginPath();
      c.rect(photo.x, photo.y, photo.w, photo.h);
      c.clip();
      behind();
      if (soft) {
        c.save();
        c.beginPath();
        c.rect(panel.x, panel.y, panel.w, panel.h);
        c.clip();
        box(pen, panel, LIGHT_GREY); // a strong blur is pale near the edge of the photo, and there the sky goes on
        soft();
        c.restore();
      }
      box(pen, panel, on ? `rgb(255 255 255/${MILK})` : '#fff', glass ? SUN : INK, glass ? 2.8 : 2);
      WORDS.forEach((text, i) => label(text, panel.x + unit * 0.9, panel.y + unit * (1.65 + i * 1.65), { size }));
      c.restore();
      pen.line([[photo.x, photo.y], [photo.x + photo.w, photo.y], [photo.x + photo.w, photo.y + photo.h], [photo.x, photo.y + photo.h], [photo.x, photo.y]], INK);
    },
  });
};
