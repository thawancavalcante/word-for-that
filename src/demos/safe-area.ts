import { drawHeart } from './lib/game-design';
import { box, dot, ring, type Box } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, SUN, timeline, ZONE, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame, measureDown, placed } from './lib/video';

const START = 0.5, COMES = 0.9, LENGTH = START + COMES + 0.4; // the buttons of the app come in over the video
const TITLE = 'My trip';

export const meta: DemoMeta = {
  alt: 'The same phone video twice: as it was made, and in the app, with buttons and text over it. The title and the coyote are inside the safe area in the middle, and the app covers neither of them.',
  replay: 'Replay',
  toggle: 'Safe area',
};

/** What to leave free at each side, in parts of the frame. These are the numbers of the prompt. */
const FREE = { top: 0.14, bottom: 0.35, side: 0.06 };
export const safeArea = ({ x, y, w, h }: Box): Box => ({ x: x + w * FREE.side, y: y + h * FREE.top, w: w * (1 - 2 * FREE.side), h: h * (1 - FREE.top - FREE.bottom) });

/** What the app puts over the video: a bar at the top, its text at the bottom left, and three buttons at the bottom right. */
export function appParts({ x, y, w, h }: Box) {
  const r = w * 0.075;
  return {
    bar: { x, y, w, h: h * 0.125 },
    text: { x: x + w * 0.05, y: y + h * 0.71, w: w * 0.69, h: h * 0.25 },
    buttons: [0.715, 0.82, 0.925].map((k): Box => ({ x: x + w * 0.865 - r, y: y + h * k - r, w: 2 * r, h: 2 * r })),
  };
}

/** Where the coyote stands, how big he is, and the middle of the title. Without the safe area, both are close to the edges. */
export function places({ x, y, w, h }: Box, on: boolean) {
  const k = w / 88, hero = { x: x + w * (on ? 0.5 : 0.56), y: y + h * (on ? 0.605 : 0.93) };
  return { k, hero, face: { x: hero.x + 11 * k, y: hero.y - 31 * k }, title: { x: x + w / 2, y: y + h * (on ? 0.22 : 0.0625) } };
}

const safeText = (on: boolean) =>
  on
    ? 'The title and the coyote are inside the yellow safe area, so the app covers neither of them.'
    : 'Without it, the title and the coyote are too close to the edges, and the app covers the title and most of the face.';

/** The buttons and texts of the app. At `k` 0 they are still outside the frame. */
function app(pen: Pen, at: Box, k: number) {
  const { c } = pen, { bar, text, buttons } = appParts(at);
  const down = (1 - k) * at.h * 0.36;
  const high = bar.y - (1 - k) * (bar.h + 4), middle = high + bar.h * 0.54, x = bar.x + bar.w * 0.08, tip = bar.h * 0.17;
  box(pen, { ...bar, y: high }, LIGHT_GREY, INK);
  pen.line([[x + tip, middle - tip], [x, middle], [x + tip, middle + tip]], INK);
  box(pen, { x: bar.x + bar.w * 0.28, y: middle - 3, w: bar.w * 0.44, h: 6 }, GREY);
  c.save();
  c.translate(0, down);
  box(pen, text, LIGHT_GREY, INK, 2, 6);
  const r = text.h * 0.17, left = text.x + text.w * 0.09;
  dot(pen, left + r, text.y + text.h * 0.3, r, '#fff');
  ring(pen, left + r, text.y + text.h * 0.3, r, INK);
  for (const [dx, dy, w] of [[2 * r + 8, 0.3, 0.42], [0, 0.62, 0.82], [0, 0.81, 0.55]] as const) {
    box(pen, { x: left + dx, y: text.y + text.h * dy - 3, w: text.w * w, h: 6 }, GREY);
  }
  buttons.forEach(({ x, y, w }, i) => {
    const q = w / 2, mx = x + q, my = y + q;
    dot(pen, mx, my, q, LIGHT_GREY);
    ring(pen, mx, my, q, INK);
    if (i === 0) drawHeart(c, mx, my, q * 0.5);
    if (i === 1) box(pen, { x: mx - q * 0.5, y: my - q * 0.4, w: q, h: q * 0.75 }, '#fff', INK, 2, 3);
    if (i === 2) pen.line([[mx - q * 0.4, my - q * 0.45], [mx + q * 0.5, my], [mx - q * 0.4, my + q * 0.45]], INK);
  });
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: (_, on) => safeText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, text = size * px, beside = 34 * px + 21, gap = small ? 18 : 40;
      const h = Math.min(H - 24 - text, ((W - 20 - beside - gap) / 2) * (16 / 9)), w = (h * 9) / 16;
      const left = (W - beside - 2 * w - gap) / 2, top = (H - h - 8 - text) / 2;
      for (const [i, name] of ['your video', 'in the app'].entries()) {
        const at = { x: left + beside + i * (w + gap), y: top, w, h }, { k, hero, title } = places(at, on);
        frame(pen, at, () => {
          if (on) box(pen, safeArea(at), ZONE, SUN, 3.4);
          placed(pen, hero.x, hero.y, k, (scene) => {
            scene.line([[-88, 0], [88, 0]], INK);
            scene.hero(0, 0, 0, 0, true, INK);
          });
          label(TITLE, title.x, title.y + text * 0.38, { size: size + 1, align: 'center' });
          if (i) app(pen, at, glide(u, START, COMES));
        });
        label(name, at.x + w / 2, top + h + 6 + text, { size, align: 'center' });
      }
      if (!on) return;
      const safe = safeArea({ x: left + beside, y: top, w, h }), middle = safe.y + safe.h / 2;
      measureDown(pen, left + beside - 15, safe.y, safe.y + safe.h, SUN);
      label('safe', left, middle - 3 * px, { size });
      label('area', left, middle + 15 * px, { size });
    },
  });
