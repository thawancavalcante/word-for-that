import type { Box } from './shapes';
import { glide, INK, mix, type Pen } from './shared';

const ARROW = 'M0 0V17L4 13.4L6.8 19.6L9.6 18.4L6.9 12.3L12.2 12Z';
const HAND = 'M-2 2A2 2 0 0 1 2 2V8.6A1.8 1.8 0 0 1 5.4 9A1.8 1.8 0 0 1 8.8 9.8A1.7 1.7 0 0 1 12 10.8V15.5C12 18 10.6 19 10.6 21.5H.6C.6 19.4-1.6 18-4.4 13.6C-5.6 11.6-3.4 10.4-2 12.2Z';
const FINGERS = 'M2 8.6V12M5.4 9V12.4M8.8 9.8V12.8';
const MOVE = 0.7; // seconds the pointer takes from one stop to the next

/** Where the tip of the pointer presses a button: near its lower right corner, so that the text stays free. */
export const pressPoint = ({ x, y, w, h }: Box) => ({ x: x + w - 10, y: y + h - 6 });

/** Where the pointer is at second u: it moves softly to each stop, arrives there at second `at` and waits for the next. */
export function pointerAt(u: number, start: { x: number; y: number }, stops: { at: number; x: number; y: number }[]) {
  return stops.reduce(({ x, y }, stop) => {
    const k = glide(u, stop.at - MOVE, MOVE);
    return { x: mix(x, stop.x, k), y: mix(y, stop.y, k) };
  }, start);
}

/** Whether a point lies on one of these places. A place that is not there at the moment can be false. */
export const isOver = (x: number, y: number, places: (Box | false)[]) =>
  places.some((at) => at && x >= at.x && x <= at.x + at.w && y >= at.y && y <= at.y + at.h);

/** A mouse pointer with its tip at x, y. Over one of the places that do something when pressed, it is a hand, as in a browser. */
export function pointer({ c, px }: Pen, x: number, y: number, places: (Box | false)[] = [], alpha = 1) {
  const k = 1.35 * Math.max(1, px * 0.85);
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(k, k);
  const hand = isOver(x, y, places);
  const shape = new Path2D(hand ? HAND : ARROW);
  c.fillStyle = '#fff';
  c.fill(shape);
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.lineJoin = c.lineCap = 'round';
  c.stroke(shape);
  if (hand) c.stroke(new Path2D(FINGERS));
  c.restore();
}

/** Three short lines at the left of the pointer, under a pressed button, so that its text stays free. */
export function clickMark({ px, line }: Pen, at: Box) {
  const k = Math.max(1, px * 0.8), x = pressPoint(at).x - 10, y = at.y + at.h;
  for (const q of [1.9, 2.3, 2.7]) {
    const [cos, sin] = [Math.cos(q), Math.sin(q)];
    line([[x + cos * 8 * k, y + sin * 8 * k], [x + cos * 18 * k, y + sin * 18 * k]], INK, 2.4);
  }
}
