import { arrow } from './lib/arrow';
import { box, outline, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, SUN, timeline, type Pen } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize, greyLines } from './lib/ui';

export const BUTTONS = ['Reply', 'Save', 'Delete'] as const;
export const PRESSES = [0.9, 2]; // seconds of each press of the Tab key
const HELD = 0.25; // seconds the key stays down
const END = 2.9;

export const meta: DemoMeta = {
  alt: 'A message with three buttons: Reply, Save and Delete. Two arrows go from button to button, and a thick yellow outline is around Delete. Below is the Tab key of a keyboard.',
  replay: 'Replay',
  toggle: 'Focus ring',
};

/** The button that the keys act on at second u. */
export const focused = (u: number) => PRESSES.filter((at) => u >= at).length;

/** Buttons of these widths in one row in the middle of `room`, with the same space between them. */
export function row(room: Box, widths: number[], h: number, gap: number): Box[] {
  let x = room.x + (room.w - widths.reduce((a, b) => a + b) - gap * (widths.length - 1)) / 2;
  return widths.map((w) => ({ x: (x += w + gap) - w - gap, y: room.y, w, h }));
}

export const focusText = (on: boolean) => {
  const last = BUTTONS[focused(END)];
  return on
    ? `Each press of Tab moves the outline to the next button. Now the Enter key would press ${last}.`
    : `Without it, Tab still moves from button to button, but you cannot see where. Would Enter press ${last}?`;
};

/** The Tab key. It goes down when it is pressed. */
function tabKey(pen: Pen, at: Box, size: number, down: boolean) {
  const top = { ...at, y: at.y + (down ? 7 : 0) };
  box(pen, { ...at, y: at.y + 9 }, LIGHT_GREY, INK, 2, 6);
  box(pen, top, down ? LIGHT_GREY : '#fff', INK, 2, 6);
  pen.label('Tab', top.x + top.w / 2, top.y + top.h / 2 + size * pen.px * 0.35, { size, align: 'center' });
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => focusText(on),
    draw(pen, u, _, on) {
      const { W, H, px, label } = pen, size = readable(px, 14, 20), unit = size * px, now = focused(u);
      const key = { x: W / 2 - unit * 2, y: H - unit * 2 - 29, w: unit * 4, h: unit * 2 };
      const page = appWindow(pen, key.y - 14);

      // The message: who wrote it, and its text.
      const sizes = BUTTONS.map((name) => buttonSize(pen, name, size)), tall = sizes[0]!.h;
      const low = page.y + page.h - tall - 20, jump = unit * 1.1, side = clamp(low - jump - 48 - page.y, 40, 110);
      const photo = { x: page.x + 18, y: page.y + 14, w: side, h: side };
      outline(pen, photo);
      pen.hero(photo.x + side / 2, photo.y + side - 2, 0, 0, true, INK, 0, side / 60);
      greyLines(pen, { x: photo.x + side + 18, y: photo.y + 4, w: page.w - side - 54, h: side - 8 }, side > 70 ? [0.4, 1, 0.9, 0.6] : [0.4, 1, 0.7]);

      const places = row({ ...page, y: low }, sizes.map(({ w }) => w), tall, pen.small ? 22 : 40);
      places.forEach((at, i) => {
        if (on && i === now) box(pen, { x: at.x - 7, y: at.y - 7, w: at.w + 14, h: at.h + 14 }, '#fff', SUN, 6, 9);
        button(pen, BUTTONS[i]!, size, at, false);
        const middle = at.x + at.w / 2, y = low - 16;
        if (!on && now) label('?', middle, y, { size: size * 1.3, align: 'center' });
        if (!on || !i || i > now) return;
        const before = places[i - 1]!, from = before.x + before.w / 2 + 6, to = middle - 6;
        const arc = Array.from({ length: 21 }, (_, n): [number, number] => [from + ((to - from) * n) / 20, y - jump * 4 * (n / 20) * (1 - n / 20)]);
        arrow(pen, arc, INK, { from: arc[17] });
      });
      tabKey(pen, key, size, PRESSES.some((at) => u >= at && u < at + HELD));
    },
  });
