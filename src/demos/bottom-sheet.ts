import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { pointerAt } from './lib/pointer';
import { box, dot, markedBox, type Box } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, SUN, timeline, type Pen } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { closeMark, gone } from './lib/ui';

export const TAP = 0.9; // seconds until the place on the map is tapped
export const GRAB = 1.9; // seconds until the finger holds the handle
const DRAG = 0.9; // seconds the finger drags
const END = 3.2;
const PEEK = 16; // % of the screen before the drag
const percent = (value: number) => pageValue(value, { unit: '%' });

export const meta: DemoMeta = {
  alt: 'A phone with a map. A tap on a place brings a panel up from the bottom edge. A finger drags it higher by its handle, and the map stays in view above it.',
  replay: 'Replay',
};

/** How much of the screen the panel covers at second u, in %. */
export function covered(u: number, value: number, on: boolean) {
  if (!on) return 0;
  const peek = Math.min(PEEK, value);
  return mix(peek * glide(u, TAP + 0.15, 0.35), value, glide(u, GRAB, DRAG));
}

/** The place moves with the map, so that it is always in the middle of what is left of it. */
export const pinY = (screen: Box, part: number) => screen.y + (screen.h * (1 - part / 100)) / 2;

export function bottomSheetText(value: number, on: boolean) {
  if (!on) return 'Without it, the details open on another page, and the map is gone.';
  const takes = `The panel covers ${percent(value)} of the screen`;
  if (value <= 20) return `${takes}. That is too little to read what is in it.`;
  if (value >= 80) return `${takes}. Almost nothing of the map is left.`;
  return `${takes}. You read the details and still see and move the map.`;
}

/** Streets, with the tapped place at x, y. */
function map(pen: Pen, x: number, y: number) {
  const street = (points: [number, number][], width: number) => pen.line(points.map(([a, b]) => [x + a, y + b]), LIGHT_GREY, width);
  street([[-200, 34], [200, -26]], 9);
  street([[-200, -78], [200, -118]], 5);
  street([[-200, 128], [200, 92]], 5);
  street([[-52, -260], [-30, 260]], 5);
  street([[46, -260], [66, 260]], 9);
  const { c } = pen, r = 8;
  c.beginPath();
  c.moveTo(x, y + 12);
  c.bezierCurveTo(x - r * 1.5, y - 2, x - r, y - 11, x, y - 11);
  c.bezierCurveTo(x + r, y - 11, x + r * 1.5, y - 2, x, y + 12);
  c.fillStyle = INK;
  c.fill();
  dot(pen, x, y - 3, 2.8, '#fff');
}

/** What is written in the panel: only the lines that fit whole. */
function details(pen: Pen, { x, y, w, h }: Box) {
  const lines = [[0.55, 14], [0.9, 8], [0.75, 8], [1, 62], [0.95, 8], [0.85, 8], [0.92, 8], [0.6, 8], [0.88, 8]] as const;
  let top = y;
  for (const [part, high] of lines) {
    if (top + high > y + h) return;
    box(pen, { x, y: top, w: w * part, h: high }, LIGHT_GREY);
    top += high + 12;
  }
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: bottomSheetText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, label } = pen;
      const unit = readable(px) * px, w = small ? 180 : 210, phone = { x: W / 2 - w / 2 - 20, y: 14, w, h: H - 28 };
      const screen = { x: phone.x + 7, y: phone.y + 7, w: w - 14, h: phone.h - 14 }, bottom = screen.y + screen.h;
      const part = covered(u, value, on), top = bottom - (screen.h * part) / 100;
      const pin = { x: screen.x + screen.w / 2, y: pinY(screen, part) };
      box(pen, phone, '#fff', INK, 3, 22);
      c.save();
      c.beginPath();
      c.roundRect(screen.x, screen.y, screen.w, screen.h, 16);
      c.clip();
      const lost = on ? 0 : clamp((u - TAP - 0.3) / 0.25);
      if (lost < 1) { // only above the panel: under it, bits of the streets would show at the edges
        c.save();
        c.beginPath();
        c.rect(screen.x, screen.y, screen.w, top - screen.y);
        c.clip();
        map(pen, pin.x, pin.y);
        c.restore();
      }
      if (lost) {
        c.globalAlpha = lost;
        box(pen, screen, '#fff');
        arrow(pen, [[screen.x + 34, screen.y + 22], [screen.x + 14, screen.y + 22]], INK);
        const from = screen.y + screen.h * 0.62;
        details(pen, { x: screen.x + 14, y: screen.y + 44, w: screen.w - 28, h: from - screen.y - 56 });
        gone(pen, { x: screen.x + 14, y: from, w: screen.w - 28, h: bottom - from - 18 }, 'no map', readable(px) * 1.2);
        c.globalAlpha = 1;
      }
      if (part) {
        // The bottom edge of the panel is under the edge of the screen: it is attached there.
        c.save();
        c.beginPath();
        c.rect(screen.x, top - 3, screen.w, bottom - top + 3);
        c.clip();
        markedBox(pen, { x: screen.x + 2, y: top, w: screen.w - 4, h: bottom - top + 20 });
        c.restore();
        pen.line([[pin.x - 20, top + 11], [pin.x + 20, top + 11]], INK, 4);
        closeMark(pen, screen.x + screen.w - 14, top + 12, unit * 0.6);
        details(pen, { x: screen.x + 14, y: top + 28, w: screen.w - 28, h: bottom - top - 38 });
      }
      c.restore();
      box(pen, phone, 'transparent', INK, 3, 22);

      if (part > 3) {
        const x = phone.x + phone.w + 20;
        arrow(pen, [[x, bottom], [x, top + 2]], SUN, { width: 3 });
        if (u >= GRAB + DRAG) label(percent(value), x + 10 + 8 * px, (top + bottom) / 2 + unit * 0.35);
      }

      // The finger: a tap on the place, then it holds the handle.
      const start = { x: screen.x + screen.w * 0.8, y: screen.y + screen.h * 0.85 }, tapped = pinY(screen, 0);
      const held = bottom - (screen.h * covered(GRAB, value, on)) / 100 + 11;
      const stops = [{ at: TAP - 0.1, x: pin.x, y: tapped + 6 }, { at: GRAB, x: pin.x + 24, y: held }];
      const at = pointerAt(u, start, on ? stops : stops.slice(0, 1));
      if (u >= GRAB) at.y += on ? top + 11 - held : 0;
      if (lost) return;
      const touching = (u >= TAP - 0.05 && u < TAP + 0.2) || u >= GRAB;
      box(pen, { x: at.x - 11, y: at.y - 11, w: 22, h: 22 }, 'rgb(255 255 255/.55)', INK, 2, 11);
      if (touching) box(pen, { x: at.x - 16, y: at.y - 16, w: 32, h: 32 }, 'transparent', INK, 1.5, 16);
    },
  });
