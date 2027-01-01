import { arrow } from './lib/arrow';
import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import { readable } from './lib/text';
import { markedPiece, marker } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize, gone, turningCircle } from './lib/ui';

export const FIRST = 0.5; // seconds until Photo 1 is clicked
export const PHOTO = 2.2; // the first photo arrives
export const SECOND = 3.6; // Photo 2 is clicked
export const END = 5.3; // the circle stops here, and the still is this moment
const AGAIN = [SECOND + 0.7, SECOND + 1.3]; // without the circle, people click again

export const meta: DemoMeta = {
  alt: 'A small app window with two buttons, Photo 1 and Photo 2. After each click a circle turns in the empty place of the photo. Photo 1 arrives and takes the place of the circle. Photo 2 is still loading.',
  replay: 'Replay',
  toggle: 'Spinner',
  stillWhenCalm: true,
};

/** What the place of the photo shows at second u. */
export const place = (u: number) => (u < FIRST ? 'empty' : u < PHOTO ? 'wait' : u < SECOND ? 'photo' : 'wait');

export const spinnerText = (on: boolean) =>
  on
    ? 'The circle turns until the photo is there. It does not say what is coming, or how much is left.'
    : 'Without it, the place stays empty. You cannot tell if the photo is loading, so you click again.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => spinnerText(on),
    draw(pen, u, _, on) {
      const { c, H, px, hero, line, label } = pen;
      const page = appWindow(pen, H - 46 - px * 24), size = readable(px), now = place(u);
      const shape = buttonSize(pen, 'Photo 1', size);
      const photos = [0, 1].map((i) => ({ ...shape, x: page.x + 16, y: page.y + 16 + i * (shape.h + 38) }));
      photos.forEach((at, i) => button(pen, `Photo ${i + 1}`, size, at, u >= (i ? SECOND : FIRST) && (i === 1 || u < SECOND)));

      const x = page.x + shape.w + 34, area = { x, y: page.y + 16, w: page.x + page.w - x - 16, h: page.h - 32 };
      const middle = { x: area.x + area.w / 2, y: area.y + area.h / 2 }, r = area.h * 0.24;
      box(pen, area, '#fff', INK);
      if (now === 'photo') {
        const low = area.y + area.h * 0.84;
        c.fillStyle = LIGHT_GREY;
        c.beginPath();
        c.ellipse(area.x + area.w * 0.76, low, area.w * 0.18, area.h * 0.4, 0, Math.PI, 0);
        c.fill();
        line([[area.x, low], [area.x + area.w, low]], INK);
        hero(area.x + area.w * 0.36, low, 0, 0, true, INK, 0, area.h / 78);
      } else if (now === 'wait' && on) {
        turningCircle(pen, middle.x, middle.y, r, u, SUN);
        // In the still, an arrow says that it turns. It comes in while the circle stops.
        c.globalAlpha = clamp((u - END + 0.3) / 0.3);
        const way = Array.from({ length: 13 }, (_, i): [number, number] => {
          const a = u * Math.PI * 2 + 0.1 + (i / 12) * 1.5;
          return [middle.x + Math.cos(a) * r * 1.55, middle.y + Math.sin(a) * r * 1.55];
        });
        arrow(pen, way, INK, { from: way[9]! });
        c.globalAlpha = 1;
      } else if (now === 'wait') gone(pen, { x: area.x + 14, y: area.y + 14, w: area.w - 28, h: area.h - 28 }, '?', size * 1.6);

      const clicks = [FIRST, SECOND, ...(on ? [] : AGAIN)], hit = clicks.findLast((s) => u >= s && u < s + 0.3);
      if (hit !== undefined) clickMark(pen, photos[hit === FIRST ? 0 : 1]!);
      const stops = photos.map((at, i) => ({ at: (i ? SECOND : FIRST) - 0.1, ...pressPoint(at) }));
      const tip = pointerAt(u, { x: page.x + shape.w * 0.9, y: page.y + page.h * 0.6 }, stops);
      pointer(pen, tip.x, tip.y, photos);

      // Time: wait, photo, wait.
      const at = (s: number) => page.x + (s / END) * page.w, low = H - 24;
      line([[page.x, low], [page.x + page.w, low]], INK);
      for (const [from, to, words] of [[FIRST, PHOTO, 'wait'], [PHOTO, SECOND, 'photo 1'], [SECOND, END, 'wait']] as const) {
        if (on && words === 'wait') markedPiece(pen, at(from), at(to), low);
        label(words, at((from + to) / 2), low - 18, { align: 'center' });
      }
      for (const s of [FIRST, PHOTO, SECOND, END]) line([[at(s), low - 9], [at(s), low + 9]], INK);
      if (pen.moving) marker(pen, at(u), low);
    },
  });
