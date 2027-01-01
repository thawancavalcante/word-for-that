import { INK, SUN, thickness, ZONE, type Pen } from './shared';

/** A rectangle in world units. */
export interface Box { x: number; y: number; w: number; h: number }

/** A filled rectangle, with a border when `stroke` is given. The border gets thicker in a small figure, like `pen.line`, but a yellow one is not made thicker than a black one: ask for more width. */
export function box({ c, px }: Pen, { x, y, w, h }: Box, fill: string, stroke?: string, width = 2, radius: number | number[] = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fillStyle = fill;
  c.fill();
  if (!stroke) return;
  c.strokeStyle = stroke;
  c.lineWidth = thickness(px, width);
  c.stroke();
}

/** The box that is the effect being taught: yellow over white, so nothing behind it shows. */
export function markedBox(pen: Pen, at: Box, width = 3) {
  box(pen, at, '#fff');
  box(pen, at, ZONE, SUN, width);
}

/** Only the border of a box, as thick as the other lines of the figure at every size. */
export const outline = ({ line }: Pen, { x, y, w, h }: Box, color = INK, width = 2) =>
  line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], color, width);

/** A filled circle. For one with a border, draw a `ring` on it. */
export function dot({ c }: Pen, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

/** Only the border of a circle. Its width works like the border of `box`. */
export function ring({ c, px }: Pen, x: number, y: number, r: number, color: string, width = 2, dash: number[] = []) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = thickness(px, width);
  c.setLineDash(dash);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.stroke();
  c.restore();
}

/** A flag on a pole that stands at x, y. Its cloth points left in every figure, to where the coyote comes from. */
export function flag({ c, line }: Pen, x: number, y: number, tall: number, wide: number, fill = '#fff') {
  const top = y - tall, high = wide * 0.74, cloth: [number, number][] = [[x, top], [x - wide, top + high / 2], [x, top + high]];
  c.beginPath();
  for (const point of cloth) c.lineTo(...point);
  c.fillStyle = fill;
  c.fill();
  line(cloth, INK);
  line([[x, y], [x, top]], INK);
}

/** Three spikes on the ground y, around the place x. */
export function spikes({ c }: Pen, x: number, y: number, wide: number, tall: number) {
  c.beginPath();
  for (const i of [-1.5, -0.5, 0.5]) for (const [a, up] of [[i, 0], [i + 0.5, tall], [i + 1, 0]] as const) c.lineTo(x + (a * wide) / 3, y - up);
  c.fillStyle = INK;
  c.fill();
}

/** Short lines around a point, from the distance `from` to the distance `to`. Angle 0 is right, and -Math.PI / 2 is up. */
export function rays({ line }: Pen, x: number, y: number, angles: number[], from: number, to: number, color = INK, width = 2) {
  for (const a of angles) line([[x + Math.cos(a) * from, y + Math.sin(a) * from], [x + Math.cos(a) * to, y + Math.sin(a) * to]], color, width);
}
