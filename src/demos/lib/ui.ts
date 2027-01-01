import { arrow } from './arrow';
import { box, dot, ring, type Box } from './shapes';
import { GREY, INK, LIGHT_GREY, SUN, thickness, type Pen } from './shared';
import { textWidth } from './text';

const SIDE = 40, TOP = 20;

/** The small app window of the UI figures, as on the entry page (src/drawings/ui.svg). Draws it empty, down to `bottom`, and returns the page area inside it. */
export function appWindow(pen: Pen, bottom: number): Box {
  const { W, line, small } = pen;
  const x = small ? 24 : SIDE, w = W - x * 2, bar = 30;
  box(pen, { x, y: TOP, w, h: bottom - TOP }, '#fff', INK);
  line([[x, TOP + bar], [x + w, TOP + bar]], INK, 2);
  for (const i of [0, 1]) dot(pen, x + 18 + i * 16, TOP + bar / 2, 4, INK);
  return { x, y: TOP + bar, w, h: bottom - TOP - bar };
}

/** Size of a button around its text. */
export function buttonSize(pen: Pen, text: string, size: number) {
  const unit = size * pen.px;
  return { w: textWidth(pen, text, size) + unit * 1.8, h: unit * 2 };
}

export function button(pen: Pen, text: string, size: number, at: Box, pressed: boolean) {
  box(pen, at, pressed ? LIGHT_GREY : '#fff', INK, 2, 4);
  pen.label(text, at.x + at.w / 2, at.y + at.h / 2 + size * pen.px * 0.35, { size, align: 'center' });
}

/** Lines of text as grey bars, spread over the height of `at`. Each width is a part of its width. */
export function greyLines(pen: Pen, at: Box, widths: number[], thick = 10) {
  const gap = (at.h - thick) / Math.max(1, widths.length - 1);
  widths.forEach((w, i) => box(pen, { x: at.x, y: at.y + i * gap, w: at.w * w, h: thick }, LIGHT_GREY));
}

/** The dark layer over a page that waits. */
export const dim = (pen: Pen, { x, y, w, h }: Box) => box(pen, { x: x + 1, y: y + 1, w: w - 2, h: h - 2 }, 'rgb(20 20 20/.4)');

/** The empty place of something that is no longer there, with a short text. */
export function gone(pen: Pen, at: Box, text: string, size: number) {
  pen.c.setLineDash([6, 6]);
  box(pen, at, '#fff', GREY);
  pen.c.setLineDash([]);
  pen.label(text, at.x + at.w / 2, at.y + at.h / 2 + size * pen.px * 0.35, { size, align: 'center' });
}

/** One row of a list: a square to tick and a line of text. Returns the square. */
export function checkRow(pen: Pen, { x, y, w, h }: Box, side: number, ticked: boolean): Box {
  const square = { x, y: y + (h - side) / 2, w: side, h: side }, middle = y + h / 2;
  box(pen, square, '#fff', INK, 2, 3);
  if (ticked) pen.line([[x + side * 0.22, middle], [x + side * 0.42, middle + side * 0.22], [x + side * 0.78, middle - side * 0.24]], INK, 2.4);
  box(pen, { x: x + side * 1.6, y: middle - 5, w: w - side * 1.6, h: 10 }, LIGHT_GREY);
  return square;
}

/** The X that closes a panel. `right` is its right end, `y` its middle. */
export function closeMark({ line }: Pen, right: number, y: number, size: number) {
  const h = size / 2;
  line([[right - size, y - h], [right, y + h]], INK);
  line([[right, y - h], [right - size, y + h]], INK);
}

/** The scroll bar at the right edge of a page, `side` wide. `part` is how far down the thumb is, 0 to 1. The grey one shows where it was at the start. */
export function scrollBar(pen: Pen, page: Box, side: number, part: number) {
  const x = page.x + page.w - side, thumb = 46, was = page.y + 5, at = was + (page.h - thumb - 10) * part;
  pen.line([[x, page.y], [x, page.y + page.h]], INK);
  if (at > was + thumb + 24) {
    box(pen, { x: x + 5, y: was, w: side - 10, h: thumb }, '#fff', GREY, 2, 6);
    arrow(pen, [[x + side / 2, was + thumb + 8], [x + side / 2, at - 7]], INK, { head: 6 });
  }
  box(pen, { x: x + 5, y: at, w: side - 10, h: thumb }, INK, INK, 2, 6);
}

/** The turning circle of a wait, at second u. It makes one turn per second. */
export function turningCircle(pen: Pen, x: number, y: number, r: number, u: number, color: string) {
  const { c, px } = pen, from = u * Math.PI * 2, width = color === SUN ? 8 : 4;
  ring(pen, x, y, r, LIGHT_GREY, width);
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = color;
  c.lineWidth = thickness(px, width);
  c.beginPath();
  c.arc(x, y, r, from - Math.PI / 2, from);
  c.stroke();
  c.restore();
}
