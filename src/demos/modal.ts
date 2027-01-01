import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { markedBox, type Box } from './lib/shapes';
import { clamp, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize, dim, gone, greyLines } from './lib/ui';

export const DELETE = 0.9; // seconds until Delete is clicked
export const TRY = 2.2; // seconds until Share, on the page behind, is clicked
const ANSWER = 3.3; // seconds until the pointer reaches the answer
const FADE = 0.25;
const QUESTION = 'Delete this note?';

export const meta: DemoMeta = {
  alt: 'A note in a small app window. Delete is clicked, the page goes dark and a window asks “Delete this note?”. A click on the page behind does nothing.',
  replay: 'Replay',
  toggle: 'Modal',
};

/** How much of the window, of the note, and of the blocked click is there at second u: 0 is nothing. */
export function shows(u: number, on: boolean) {
  const k = clamp((u - DELETE) / FADE);
  return on ? { modal: k, note: 1, blocked: u >= TRY } : { modal: 0, note: 1 - k, blocked: false };
}

/** The window in the middle of the space under the buttons of the page, with its two answers side by side. */
export function places(page: Box, top: number, unit: number, words: number, keep: { w: number; h: number }, del: { w: number; h: number }) {
  const pad = unit * 0.9, answers = keep.w + unit * 0.7 + del.w;
  const w = Math.max(words, answers) + pad * 2, h = pad * 2 + unit * 1.9 + keep.h;
  const modal = { x: page.x + (page.w - w) / 2, y: top + (page.y + page.h - top - h) / 2, w, h };
  const x = modal.x + (w - answers) / 2, y = modal.y + h - pad - keep.h;
  return { modal, keep: { ...keep, x, y }, del: { ...del, x: x + keep.w + unit * 0.7, y } };
}

export const modalText = (on: boolean) =>
  on
    ? 'You cannot use the page until you choose Keep or Delete. The Escape key counts as Keep.'
    : 'Without it, one wrong click deletes the note. Nothing asks you first.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: (_, on) => (on ? ANSWER + 0.2 : 2),
    rest: (_, on) => (on ? ANSWER + 0.2 : 2),
    say: (_, on) => modalText(on),
    draw(pen, u, _, on) {
      const { c, H, px, label } = pen;
      const page = appWindow(pen, H - 20), pad = 20, size = readable(px), unit = size * px;
      const { modal: view, note, blocked } = shows(u, on);

      // The page: a note and two buttons.
      const share = { ...buttonSize(pen, 'Share', size), x: page.x + pad, y: page.y + 14 };
      const remove = { ...buttonSize(pen, 'Delete', size), x: 0, y: share.y };
      remove.x = page.x + page.w - pad - remove.w;
      const top = share.y + share.h + 38; // room for the click
      const text = { x: page.x + pad, y: top, w: page.w - pad * 2, h: page.y + page.h - top - pad };
      c.globalAlpha = note;
      greyLines(pen, text, [0.55, 1, 0.94, 1, 0.9, 0.97, 0.7]);
      c.globalAlpha = 1 - note;
      if (note < 1) {
        gone(pen, text, 'all gone', size * 1.2);
      }
      c.globalAlpha = 1;
      button(pen, 'Share', size, share, false);
      const clicked = u >= DELETE && (!on || u < DELETE + 0.5);
      button(pen, 'Delete', size, remove, clicked);
      if (clicked) clickMark(pen, remove);

      // The window over it.
      const big = pen.small ? size : size * 1.3, title = big * 1.1;
      const { modal, keep, del } = places(page, share.y + share.h, big * px, textWidth(pen, QUESTION, title), buttonSize(pen, 'Keep', big), buttonSize(pen, 'Delete', big));
      c.globalAlpha = view;
      dim(pen, page);
      if (view) {
        markedBox(pen, modal);
        label(QUESTION, modal.x + modal.w / 2, modal.y + big * px * 1.8, { size: title, align: 'center' });
        button(pen, 'Keep', big, keep, false);
        button(pen, 'Delete', big, del, false);
      }
      c.globalAlpha = 1;

      const outside = pressPoint(share), start = { x: page.x + page.w * 0.45, y: page.y + page.h * 0.75 };
      const stops = [{ at: DELETE - 0.1, ...pressPoint(remove) }, { at: TRY - 0.1, ...outside }, { at: ANSWER, ...pressPoint(keep) }];
      if (blocked) {
        pointer(pen, outside.x, outside.y, [], 0.45);
        clickMark(pen, share);
        label('blocked', share.x + share.w + unit * 0.9, share.y + share.h / 2 + unit * 0.35, { size });
      }
      const tip = pointerAt(u, start, on ? stops : stops.slice(0, 1));
      pointer(pen, tip.x, tip.y, clicked || !view ? [share, remove] : [keep, del]);
    },
  });
