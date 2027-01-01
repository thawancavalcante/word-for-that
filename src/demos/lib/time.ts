import { INK, SUN, thickness, type Pen } from './shared';

// Every x, from, to and now in this file is a place in world units, not a second. The figure turns its seconds into places.

/** The yellow piece of a strip of time: how long the effect lasts. */
export function markedPiece({ c }: Pen, from: number, to: number, y: number) {
  c.fillStyle = SUN;
  c.fillRect(from, y - 9, to - from, 18);
}

/** The moment that the figure shows, on a strip of time. */
export const marker = ({ line }: Pen, x: number, y: number) => line([[x, y - 12], [x, y + 12]], INK, 2);

/** The strip of time under a figure, from x0 to x1, with the piece from `from` to `to` marked. The marker of `now` is there only while playing: in the still it would look like one more event. With the effect off, give `to` = `from`: a piece without length is a thick black mark. */
export function timeStrip(pen: Pen, { x0, x1, y, from, to, now }: { x0: number; x1: number; y: number; from: number; to: number; now: number }) {
  const h = thickness(pen.px, 2);
  pen.c.fillStyle = INK; // not `pen.line`: its round ends would stick out of a yellow piece at the start or at the end
  for (const [a, b] of [[x0, from], [to, x1]] as const) pen.c.fillRect(a, y - h / 2, b - a, h);
  if (to > from) markedPiece(pen, from, to, y);
  else pen.line([[from, y - 9], [from, y + 9]], INK, 5);
  if (pen.moving) marker(pen, now, y);
}

/** A length of time: a line with a short mark at each end. */
export function measure({ line }: Pen, x0: number, x1: number, y: number, color = INK, width = 2) {
  line([[x0, y], [x1, y]], color, width);
  for (const x of [x0, x1]) line([[x, y - 6], [x, y + 6]], color, width);
}
