import { thickness, type Pen } from './shared';

type Point = [number, number];

/**
 * A line through `points` that ends in an open head. A dash is only for the line.
 * The head grows with the width, so that it stays open; `head` sets its length.
 * It points away from the last point before the tip. On a curve that is too close: give a `from` further back, or the line runs into one side of the head.
 */
export function arrow(
  { px, line }: Pen, points: Point[], color: string,
  { width = 2, dash, head = Math.max(8, width * 3.5), from }: { width?: number; dash?: number[]; head?: number; from?: Point } = {},
) {
  line(points, color, width, dash);
  const [before, [x, y]] = points.slice(-2) as [Point, Point], [ax, ay] = from ?? before;
  const long = Math.hypot(x - ax, y - ay), dx = (x - ax) / long, dy = (y - ay) / long;
  const back = thickness(px, head), side = thickness(px, head - 1);
  const bx = x - dx * back, by = y - dy * back;
  line([[bx - dy * side, by + dx * side], [x, y], [bx + dy * side, by - dx * side]], color, width);
}
