import { spoken } from './language';
import { labelFont, type Pen } from './shared';

/** Text size for `pen.label` in a window or another small place: at least `css` pixels on a phone, and growing with the drawing on a big screen. */
export const readable = (px: number, css = 14, least = 17) => Math.max(css, least / px);

/** Width of a label in world units. */
export function textWidth({ c, px }: Pen, text: string, size: number) {
  c.font = labelFont(size, px);
  return c.measureText(spoken(c, text)).width;
}

/** The biggest size, up to `size`, at which the text fits in `room`. */
export const fitted = (pen: Pen, text: string, size: number, room: number) =>
  size * Math.min(1, room / textWidth(pen, text, size));
