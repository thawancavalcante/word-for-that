import { pageValue } from '../lib/prompt';
import { box } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, gone } from './lib/ui';

export const PHOTOS = 10;
export const END = 2.6;
const percent = (value: number) => pageValue(value, { unit: '%' });

export const meta: DemoMeta = {
  alt: 'An app window sends ten photos. A line under them fills from left to right as the photos are sent. The empty part of the line is what is left.',
  replay: 'Replay',
  toggle: 'Progress bar',
};

/** How much of the work is done at second u, in %. The play stops at the value. */
export const done = (u: number, value: number) => value * glide(u, 0.3, END - 0.6);

/** How many whole photos are sent when so much of the work is done. */
export const sent = (part: number) => Math.floor((part / 100) * PHOTOS + 1e-9);

export function progressText(value: number, on: boolean) {
  if (!on) return 'Without it, you only know that photos are being sent. One is left, or nine: you cannot tell.';
  const left = PHOTOS - sent(value);
  if (!left) return `The line is full: ${percent(value)} is done, and all ${PHOTOS} photos are sent.`;
  if (left === PHOTOS) return `At ${percent(value)} the line is empty: no photo is sent yet, and all ${PHOTOS} are left.`;
  return `${percent(value)} of the line is full: ${sent(value)} of ${PHOTOS} photos ${sent(value) === 1 ? 'is' : 'are'} sent. The empty part is what is left.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: progressText,
    draw(pen, u, value, on) {
      const { H, px, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px, 14, 18), unit = size * px, x = page.x + 24, w = page.w - 48;
      const part = done(u, value), ready = on ? sent(part) : 0;
      label(`Sending ${PHOTOS} photos`, x, page.y + unit * 1.5, { size });

      // The bar near the bottom, with its percent beside it and what is left under it.
      const high = 30, low = page.y + page.h - unit * 1.9 - high, room = textWidth(pen, '100%', size) + 14;
      const bar = { x, y: low, w: w - room, h: high };
      if (on) {
        box(pen, bar, '#fff');
        if (part > 0) box(pen, { ...bar, w: (bar.w * part) / 100 }, SUN);
        box(pen, bar, 'transparent', INK, 2.4);
        label(percent(Math.round(part)), x + w, low + high / 2 + unit * 0.35, { size, align: 'right' });
        label(`${PHOTOS - ready} left`, bar.x + bar.w, low + high + unit * 1.25, { size, align: 'right' });
      } else gone(pen, { ...bar, y: low - 8, w, h: high + 16 }, 'how much is left?', size);

      // The photos: a sent one is grey with a tick.
      const top = page.y + unit * 2.3, gap = 12, tile = { w: (w - gap * 4) / 5, h: (low - 22 - top - gap) / 2 };
      for (let i = 0; i < PHOTOS; i++) {
        const at = { ...tile, x: x + (i % 5) * (tile.w + gap), y: top + Math.floor(i / 5) * (tile.h + gap) };
        const [cx, cy, k] = [at.x + at.w / 2, at.y + at.h / 2, Math.min(at.w, at.h) * 0.24];
        box(pen, at, i < ready ? LIGHT_GREY : '#fff', i < ready ? INK : GREY);
        if (i < ready) line([[cx - k, cy], [cx - k * 0.25, cy + k * 0.75], [cx + k, cy - k * 0.75]], INK, 3);
      }
    },
  });
