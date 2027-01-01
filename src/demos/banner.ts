import { arrow } from './lib/arrow';
import { pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, dot, markedBox, type Box } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, timeline } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize, checkRow, gone } from './lib/ui';

export const OPEN = 0.7; // seconds until the message comes
const PUSH = 0.4; // seconds the page takes to move down
export const TICK = 2.1; // seconds until a row of the page is ticked
const FIX = 3.4; // seconds until the pointer reaches the button
export const LOCK = 3; // without it: seconds until the account stops

export const meta: DemoMeta = {
  alt: 'A list in a small app window. A wide message, “Your card expired”, opens under the top bar and pushes the list down. It is still there after a row of the list is ticked.',
  replay: 'Replay',
  toggle: 'Banner',
};

/** How open the message is, and how much of the list is gone, at second u. */
export const shows = (u: number, on: boolean) => ({
  open: on ? glide(u, OPEN, PUSH) : 0,
  gone: on ? 0 : clamp((u - LOCK) / 0.25),
});

/** The message under the top bar of the app, and how many whole rows fit under it before and after it comes. */
export function layout(page: Box, unit: number) {
  const top = page.y + unit * 1.9, h = unit * 2 + 18, row = Math.max(unit * 2.1, 44);
  const room = page.y + page.h - top - 8;
  return { message: { x: page.x + 2, y: top + 2, w: page.w - 4, h: h - 2 }, row, before: Math.floor(room / row), after: Math.floor((room - h) / row) };
}

export const bannerText = (on: boolean) =>
  on
    ? 'The message pushes the page down. You can keep working, and it stays until you fix the card.'
    : 'Without it, nothing tells you that the card expired. One day the account just stops.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => FIX + 0.2,
    rest: () => FIX + 0.2,
    say: (_, on) => bannerText(on),
    draw(pen, u, _, on) {
      const { c, H, px, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px), unit = size * px, left = page.x + 20;
      const { message, row, before, after } = layout(page, unit);
      const { open, gone: lost } = shows(u, on), top = message.y - 2, push = (message.h + 2) * open;

      // The list. The last rows leave when the message pushes them.
      const at = (i: number) => ({ x: left, y: top + 4 + push + i * row, w: page.w * [0.62, 0.7, 0.54][i % 3]!, h: row });
      for (let i = 0; i < before; i++) {
        c.globalAlpha = (i < after ? 1 : 1 - open) * (1 - lost);
        checkRow(pen, at(i), unit, i === 1 && u >= TICK);
      }
      c.globalAlpha = lost;
      if (lost) {
        const place = { x: left, y: top + 20, w: page.w - 40, h: page.y + page.h - top - 40 };
        gone(pen, place, 'account locked', size * 1.2);
        const x = page.x + page.w / 2, y = place.y + place.h / 2 - unit * 1.1; // a closed lock
        c.lineWidth = 3;
        c.strokeStyle = INK;
        c.beginPath();
        c.moveTo(x - unit * 0.42, y - unit * 0.9);
        c.arc(x, y - unit * 1.4, unit * 0.42, Math.PI, 0);
        c.lineTo(x + unit * 0.42, y - unit * 0.9);
        c.stroke();
        box(pen, { x: x - unit * 0.7, y: y - unit * 0.95, w: unit * 1.4, h: unit * 1.05 }, INK, INK, 2, 3);
        dot(pen, x, y - unit * 0.42, unit * 0.16, '#fff');
      }
      c.globalAlpha = 1;

      // The message, between the bar of the app and the list.
      const fix = { ...buttonSize(pen, 'Fix', size), x: 0, y: top + push - message.h + 8 };
      fix.x = page.x + page.w - 20 - fix.w;
      if (open) {
        c.save();
        c.beginPath();
        c.rect(page.x, top, page.w, page.h);
        c.clip();
        markedBox(pen, { ...message, y: message.y + push - message.h - 2 });
        label('Your card expired', left, fix.y + fix.h / 2 + unit * 0.35, { size });
        button(pen, 'Fix', size, fix, false);
        c.restore();
        const x = page.x + page.w * 0.8, from = top + push + 10;
        c.globalAlpha = open;
        arrow(pen, [[x, from], [x, from + message.h]], INK, { head: 9 });
        c.globalAlpha = 1;
      }
      box(pen, { x: left, y: page.y + (top - page.y) / 2 - 7, w: page.w * 0.3, h: 14 }, LIGHT_GREY);
      line([[page.x, top], [page.x + page.w, top]], INK);

      const second = at(1), square = { x: second.x, y: second.y + (row - unit) / 2, w: unit, h: unit };
      const stops = [{ at: TICK - 0.1, ...pressPoint(square) }, { at: FIX, ...pressPoint(fix) }];
      const tip = pointerAt(u, { x: page.x + page.w * 0.5, y: page.y + page.h * 0.75 }, on ? stops : stops.slice(0, 1));
      pointer(pen, tip.x, tip.y, [lost < 1 && square, open > 0 && fix]);
    },
  });
