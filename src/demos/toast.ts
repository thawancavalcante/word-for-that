import { pageValue } from '../lib/prompt';
import { clickMark, pointer, pressPoint } from './lib/pointer';
import { box, markedBox, type Box } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize } from './lib/ui';

const CLICK = 2; // seconds until Save is clicked
const SLIDE = 0.6; // seconds the message takes to come in, and to leave
const SPAN = 14; // seconds on the strip, the same for every value
const FASTER = 3;
const time = (seconds: number) => pageValue(seconds, { unit: 's' });

export const meta: DemoMeta = {
  alt: 'A small app window. Save is clicked, and the message “Saved” appears in the corner, stays for a while and leaves.',
  replay: 'Replay',
};

/** The seconds between which the message stays: the yellow piece of the strip. */
export const stay = (seconds: number) => ({ from: CLICK, to: CLICK + seconds });

/** Where a line of the document ends. A line at the height of the message's top border stops before the message, so that the two never touch. */
export function lineEnd(line: Box, message: Box) {
  const atBorder = line.y < message.y + 8 && line.y + line.h > message.y - 8;
  return Math.min(line.x + line.w, atBorder ? message.x - 14 : Infinity);
}

/** How much of the message is in view at second u: 0 is outside, 1 is in its place. */
export function inView(u: number, seconds: number, on: boolean) {
  const { from, to } = stay(seconds);
  if (!on || u < from) return 0;
  return u < to ? 1 - (1 - clamp((u - from) / SLIDE)) ** 3 : 1 - clamp((u - to) / SLIDE) ** 2;
}

/** The moment shown when still: the middle of the stay. */
export const restTime = (seconds: number) => (stay(seconds).from + stay(seconds).to) / 2;

export function toastText(seconds: number, on: boolean) {
  if (!on) return `Without it, you click Save and nothing answers. Shown ${FASTER} times faster.`;
  return `The message stays for ${time(seconds)} and leaves by itself. Shown ${FASTER} times faster.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1 / FASTER,
    length: (seconds) => CLICK + seconds + 2,
    rest: restTime,
    say: toastText,
    draw(pen, u, seconds, on, moving) {
      const { c, H, px, line, label } = pen;
      const page = appWindow(pen, H - (pen.small ? 92 : 104));
      const pad = 20, size = readable(px), left = page.x + pad;

      const big = readable(px, 16, 20), unit = big * px;
      const message = { x: 0, y: 0, w: textWidth(pen, 'Saved', big) + unit * 3.2, h: unit * 2.3 }; // in its place
      message.x = page.x + page.w - 14 - message.w;
      message.y = page.y + page.h - 14 - message.h;

      // The document, with the Save button at its top right.
      const save = { ...buttonSize(pen, 'Save', size), x: 0, y: page.y + 14 };
      save.x = page.x + page.w - pad - save.w;
      const lines = save.y + save.h + 18, gap = (page.y + page.h - lines) / 5;
      box(pen, { x: left, y: save.y + save.h / 2 - 8, w: page.w * 0.4, h: 16 }, LIGHT_GREY);
      [0.6, 0.96, 0.88, 0.94, 0.84].forEach((w, i) => {
        const row = { x: left, y: lines + i * gap, w: (page.w - pad * 2) * w, h: 10 };
        box(pen, { ...row, w: lineEnd(row, message) - left }, LIGHT_GREY);
      });
      const clicked = u >= CLICK;
      button(pen, 'Save', size, save, clicked && (!moving || u < CLICK + 0.6));

      const view = inView(u, seconds, on);
      if (view) {
        const { x, w, h } = message, y = message.y + (h + 14) * (1 - view);
        c.save();
        c.beginPath();
        c.rect(page.x + 1, page.y + 1, page.w - 2, page.h - 2);
        c.clip();
        markedBox(pen, { x, y, w, h });
        const tick = x + unit * 0.9, middle = y + h / 2;
        line([[tick, middle], [tick + unit * 0.3, middle + unit * 0.3], [tick + unit * 0.9, middle - unit * 0.35]], INK, 2.4);
        label('Saved', tick + unit * 1.35, middle + unit * 0.35, { size: big });
        c.restore();
      }

      const tip = pressPoint(save), k = glide(u, 0, CLICK - 0.3);
      if (clicked && (!moving || u < CLICK + 1.2)) clickMark(pen, save);
      pointer(pen, mix(page.x + page.w * 0.36, tip.x, k), mix(page.y + page.h * 0.72, tip.y, k), [save]);

      // Time, always 14 seconds wide, with the stay marked.
      const x0 = page.x, wide = page.w, low = H - 32;
      const x = (s: number) => x0 + (Math.min(s, SPAN) / SPAN) * wide;
      const { from, to } = stay(on ? seconds : 0);
      timeStrip(pen, { x0, x1: x0 + wide, y: low, from: x(from), to: x(to), now: x(u) });
      if (on) label(`stays ${time(seconds)}`, x((from + to) / 2), low - 20, { align: 'center' });
      else label('click, then nothing', x(CLICK) - 3, low - 20);
    },
  });
