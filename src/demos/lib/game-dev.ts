import { drawSword } from './game-design';
import { dot, type Box } from './shapes';
import { INK, type Pen } from './shared';

/** The path of a movement between two moments. `at` gives the place at a moment. */
export function trail({ line }: Pen, at: (t: number) => [number, number], from: number, to: number, color: string, dash?: number[]) {
  if (to <= from) return;
  const steps = Math.ceil((to - from) * 60);
  line(Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps)), color, 2, dash);
}

/** Where a path has to end so that it does not run through the coyote, who stands at (x, y) with this scale: the first moment inside the space he fills. A path that comes from below reaches his feet. */
export function clearOf(at: (t: number) => [number, number], from: number, to: number, x: number, y: number, scale: number) {
  for (let t = from; t < to; t += 1 / 240) {
    const [px, py] = at(t);
    if (Math.abs(px - x) < 29 * scale && py < y - 1 && py > y - 50 * scale) return t;
  }
  return to;
}

/** A round enemy that stands at (x, y) and looks left. It is 44 wide and 33 tall at scale 1. `squash`, from 0 to 1, presses it down. A copy of a past moment is grey. */
export function drawEnemy(pen: Pen, x: number, y: number, scale: number, squash = 0, hurt = false, color = INK) {
  const { c } = pen;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale * (1 - squash * 0.25));
  c.beginPath();
  c.moveTo(-22, 0);
  c.bezierCurveTo(-26, -44, 26, -44, 22, 0);
  c.closePath();
  c.fillStyle = '#fff';
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.8;
  c.lineCap = 'round';
  if (hurt) {
    for (const eye of [-9, 3]) { // two crosses
      c.moveTo(eye - 3, -18); c.lineTo(eye + 3, -12);
      c.moveTo(eye + 3, -18); c.lineTo(eye - 3, -12);
    }
  } else {
    c.moveTo(-14, -22); c.lineTo(-5, -18);
    c.moveTo(7, -22); c.lineTo(-1, -18);
  }
  c.moveTo(-10, -7); c.lineTo(2, -7);
  c.stroke();
  if (!hurt) for (const eye of [-9, 3]) dot(pen, eye, -14, 2, color);
  c.restore();
}

/** Three short lines over an enemy of that scale at (x, y): it was hit. */
export function hitMarks({ line }: Pen, x: number, y: number, scale: number) {
  for (const side of [-1, 0, 1]) line([[x + side * 9 * scale, y - (29 - Math.abs(side)) * scale], [x + side * 13 * scale, y - (34 - Math.abs(side)) * scale]], INK, 2.5);
}

export const HILT = 26; // from the middle of the coyote to the start of the blade, at scale 1
export const HOLD = 14; // how high he holds the sword

/** The coyote with the big sword. At angle 0 the sword points right. */
export function swordsman({ c, hero }: Pen, x: number, y: number, scale: number, angle: number, vx = 0, t = 0) {
  hero(x, y, vx, 0, true, INK, t, scale);
  drawSword(c, x + (HILT - 5) * scale, y - HOLD * scale, angle, 2, { scale });
}

/** What is drawn on one square piece of a level: G is grass, D the ground under it, B brick and L a ladder. */
export function drawPiece({ line }: Pen, piece: 'G' | 'D' | 'B' | 'L', { x, y, w: t }: Box) {
  const at = (points: [number, number][], width = 1.6) => line(points.map(([a, b]) => [x + a * t, y + b * t]), INK, width);
  if (piece === 'G') {
    at([[0, 0.3], [0.17, 0.46], [0.34, 0.3], [0.5, 0.46], [0.67, 0.3], [0.84, 0.46], [1, 0.3]]);
  } else if (piece === 'D') {
    for (const [a, b] of [[0.25, 0.3], [0.7, 0.45], [0.35, 0.72]] as const) at([[a, b], [a + 0.09, b]], 2.4);
  } else if (piece === 'B') {
    at([[0, 0.5], [1, 0.5]]);
    at([[0.5, 0], [0.5, 0.5]]);
    at([[0.25, 0.5], [0.25, 1]]);
    at([[0.75, 0.5], [0.75, 1]]);
  } else {
    for (const a of [0.24, 0.76]) at([[a, 0], [a, 1]], 2.4);
    for (const b of [0.25, 0.75]) at([[0.24, b], [0.76, b]], 2.4);
  }
}
