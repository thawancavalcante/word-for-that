import { box } from './shapes';
import { clamp, GREY, INK, mix, SUN, type Pen } from './shared';

/** A coin seen from the front. Yellow only when it is the effect being taught. */
export function drawCoin(c: CanvasRenderingContext2D, x: number, y: number, r: number, { marked = false, alpha = 1 } = {}) {
  c.save();
  c.globalAlpha *= alpha;
  c.lineWidth = Math.max(1.4, r * 0.17);
  c.strokeStyle = INK;
  c.fillStyle = marked ? SUN : '#fff';
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(x, y - r * 0.4);
  c.lineTo(x, y + r * 0.4);
  c.stroke();
  c.restore();
}

export const SWORDS = [{ long: 24, wide: 6 }, { long: 38, wide: 9 }, { long: 54, wide: 14 }] as const;

/** A sword held at (x, y). It points right at angle 0, and level 0, 1 or 2 makes it longer and wider. For a faded one, give a grey. */
export function drawSword(c: CanvasRenderingContext2D, x: number, y: number, angle: number, level: number, { scale = 1, color = INK } = {}) {
  const { long, wide } = SWORDS[level]!;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = color;
  c.fillStyle = '#fff';
  c.lineWidth = 2;
  c.beginPath(); // blade
  c.moveTo(5, -wide / 2);
  c.lineTo(5 + long - wide * 0.7, -wide / 2);
  c.lineTo(5 + long, 0);
  c.lineTo(5 + long - wide * 0.7, wide / 2);
  c.lineTo(5, wide / 2);
  c.closePath();
  c.fill();
  c.stroke();
  if (level === 2) { c.beginPath(); c.moveTo(12, 0); c.lineTo(5 + long - wide, 0); c.stroke(); }
  c.lineWidth = 3.4;
  c.beginPath(); // guard and handle
  c.moveTo(4, -wide / 2 - 4);
  c.lineTo(4, wide / 2 + 4);
  c.moveTo(4, 0);
  c.lineTo(-8, 0);
  c.stroke();
  c.restore();
}

/** A chest that stands at (x, floor). With a sword it has no lid and the sword stands in it. An empty one that was opened is grey, with its lid up. */
export function drawChest(pen: Pen, x: number, floor: number, w: number, { open = false, sword = false, marked = false } = {}) {
  const h = w * 0.42, lid = w * 0.3, left = x - w / 2, top = floor - h, color = open && !sword ? GREY : INK;
  if (sword) drawSword(pen.c, x, top - 1, -Math.PI / 2, 0, { scale: w / 46 });
  else if (open) { // the lid turns around its left end
    pen.c.save();
    pen.c.translate(left, top);
    pen.c.rotate(-0.45);
    box(pen, { x: 0, y: -lid, w, h: lid }, '#fff', color, 1.5, [lid, lid, 0, 0]);
    pen.c.restore();
  } else box(pen, { x: left, y: top - lid, w, h: lid }, '#fff', color, 1.5, [lid, lid, 0, 0]);
  box(pen, { x: left, y: top, w, h }, marked ? SUN : '#fff', color, 1.5);
  if (!open && !sword) box(pen, { x: x - 2.5, y: top - 2, w: 5, h: 6 }, color); // the lock
}

/** A fireball that flies to the right: a ball with r as its radius, and three lines behind it. */
export function drawFireball(c: CanvasRenderingContext2D, x: number, y: number, r: number, { color = INK, alpha = 1 } = {}) {
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = Math.max(1.6, r * 0.24);
  c.lineCap = 'round';
  c.beginPath();
  for (const [side, long] of [[-0.7, 1.9], [0, 2.6], [0.7, 1.9]] as const) {
    c.moveTo(x - r * 1.35, y + side * r);
    c.lineTo(x - r * long, y + side * r);
  }
  c.stroke();
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.restore();
}

/** A heart, for life. r is about half of its height. */
export function drawHeart(c: CanvasRenderingContext2D, x: number, y: number, r: number, { color = INK, fill = '#fff' } = {}) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, r);
  c.bezierCurveTo(-r * 1.9, -r * 0.2, -r * 0.9, -r * 1.5, 0, -r * 0.5);
  c.bezierCurveTo(r * 0.9, -r * 1.5, r * 1.9, -r * 0.2, 0, r);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 2.2;
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
}

const STAND = 0.35, HOP = 0.4; // seconds on each step, and in the air to the next one

/** Seconds to stand once on each of `steps` steps. */
export const climbTime = (steps: number) => steps * STAND + (steps - 1) * HOP;

/** A climb over steps, with one jump between two of them. `i` is the step he stands on, or the one he is about to reach. */
export function climb(steps: { x: number; y: number }[], u: number) {
  const last = steps.length - 1, n = Math.min(last, Math.floor(u / (STAND + HOP) + 1e-6));
  const way = n === last ? 0 : clamp((u - n * (STAND + HOP) - STAND) / HOP);
  const from = steps[n]!, to = steps[Math.min(last, n + 1)]!, high = Math.max(0, from.y - to.y) * 0.5 + 24;
  return {
    i: way > 0.5 ? n + 1 : n,
    x: mix(from.x, to.x, way),
    y: mix(from.y, to.y, way) - Math.sin(Math.PI * way) * high,
    vy: way < 0.5 ? -1 : 1,
    on: way === 0,
  };
}
