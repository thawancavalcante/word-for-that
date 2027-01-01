import { dot } from './shapes';
import { clamp, INK, LIGHT_GREY, SUN, type Pen } from './shared';
import { measure } from './time';

const SIDE = 20; // empty space left and right of the bars

/** One bar of a sound, around the height y. A bar that has not played yet is faint, also inside a drawing that is faint already. */
export function soundBar({ c }: Pen, x: number, y: number, width: number, height: number, color: string, played: boolean) {
  const h = Math.max(2, height), alpha = c.globalAlpha;
  c.globalAlpha = alpha * (played ? 1 : 0.28);
  c.fillStyle = color;
  c.fillRect(x, y - h / 2, width, h);
  c.globalAlpha = alpha;
}

/** Where second s lies in a figure that shows `seconds` from left to right. */
export const timeX = (W: number, seconds: number, s: number) => SIDE + (s / seconds) * (W - 2 * SIDE);

interface Row {
  y: number; // the middle of the bars
  height: number; // of a bar at full level
  step: number; // from one bar to the next; a bar fills the first 55% of it
  level(s: number): number; // 0 to 1
  color(s: number): string;
}

/** One sound as a row of bars. While it plays, a line shows the moment and the bars to come are pale. */
export function soundRow(pen: Pen, seconds: number, now: number | undefined, { y, height, step, level, color }: Row) {
  const { W, line } = pen;
  for (let x = SIDE; x < W - SIDE; x += step) {
    const s = ((x + step * 0.275 - SIDE) / (W - 2 * SIDE)) * seconds; // the middle of the bar
    soundBar(pen, x, y, step * 0.55, clamp(level(s)) * height, color(s), now === undefined || s <= now);
  }
  if (now === undefined) return;
  const x = timeX(W, seconds, now);
  line([[x, y - height / 2], [x, y + height / 2 + 6]], INK, 2); // not higher than a full bar: the name of the row is there
}

export interface Step { s: number; before: number; after: number } // the second in the middle of a bar, and its level without and with the effect

/** A sound as bars that stand on a line, to compare its level before and after. What was added is yellow, what was taken away stays in pale yellow. */
export function levelBars(pen: Pen, bars: Step[], { x, y, height, width, now = Infinity }: { x(s: number): number; y: number; height: number; width: number; now?: number }) {
  const { c } = pen, whole = c.globalAlpha;
  for (const { s, before, after } of bars) {
    const part = (from: number, to: number, color: string, alpha: number) => {
      c.globalAlpha = whole * alpha * (s <= now ? 1 : 0.28);
      c.fillStyle = color;
      c.fillRect(x(s) - width / 2, y - to * height, width, (to - from) * height);
    };
    part(0, Math.min(before, after), INK, 1);
    if (after > before) part(before, after, SUN, 1);
    if (after < before) part(after, before, SUN, 0.5);
  }
  c.globalAlpha = whole;
}

/** Level of steps that land at the given moments. */
export const landing = (s: number, moments: number[]) => {
  const last = moments.findLast((at) => s >= at);
  return last === undefined ? 0 : clamp(1 - (s - last) / 0.3) ** 2;
};

/** Height of the bars of a sound that stays about equally loud, so that a change of volume is what people see. Only for the picture. */
export const steady = (s: number) => 0.8 + 0.2 * Math.abs(Math.sin(s * 7.3) * Math.cos(s * 2.9 + 1));

/** A sound taken apart, from its low part to its high part: the pitch of each wave in Hz. */
export const PARTS = [90, 300, 1000, 3200, 10_000];

export const SPAN = 5; // seconds that a figure of tone shows, left to right
export const CLOSE = 2; // the sound as it was comes first, then the filter moves in
export const CLOSING = 0.3; // seconds it takes

/** Where the waves of a figure of tone lie. `left` is the middle of what makes the sounds, beside them. */
export const toneSpace = ({ W, small }: Pen) => ({ left: small ? 48 : 66, x0: small ? 96 : 130, x1: W - 20, high: small ? 40 : 52, low: small ? 220 : 280 });

/** Under the waves: how long the sound stays as it was, and from when on it is changed. Without `after`, nothing changes. */
export function beforeAfter(pen: Pen, x0: number, x1: number, before: string, after?: string) {
  const { px, small, label } = pen, y = toneSpace(pen).low + (small ? 38 : 48);
  const part = (from: number, to: number, text: string) => {
    const [a, b] = [from, to].map((s) => x0 + (s / SPAN) * (x1 - x0)) as [number, number];
    measure(pen, a, b, y);
    label(text, (a + b) / 2, y + 13 + 11 * px, { align: 'center' });
  };
  if (!after) return part(0, SPAN, before);
  part(0, CLOSE - 0.05, before);
  part(CLOSE + 0.05, SPAN, after);
}

interface Tone {
  x0: number;
  x1: number;
  high: number; // y of the highest part
  low: number; // y of the lowest part
  seconds: number; // from x0 to x1
  now?: number; // the moment, while it plays
  gain(hz: number, s: number): number; // how much of a part is there at second s: 1 is all of it
  before?(hz: number): number; // how much was there without the effect
  size?: number; // height of a wave at gain 1: smaller leaves room for a gain above 1
}

/** The low and high parts of one sound as waves: slow ones at the bottom, quick ones at the top. What is taken away stays visible in pale yellow. */
export function toneRows(pen: Pen, { x0, x1, high, low, seconds, now = seconds, gain, before = () => 1, size = 1 }: Tone) {
  const { c, line } = pen, gap = (low - high) / (PARTS.length - 1), whole = c.globalAlpha;
  const xNow = x0 + (now / seconds) * (x1 - x0);
  PARTS.forEach((hz, i) => {
    const y = low - i * gap, length = 110 * 0.57 ** i; // drawn length of one wave: its real one would be far too short
    const level = (x: number) => gain(hz, ((x - x0) / (x1 - x0)) * seconds);
    const wave = (from: number, to: number, tall: (x: number) => number, color: string) => {
      const points: [number, number][] = [];
      for (let x = from; x <= to; x += 0.5) points.push([x, y - Math.sin(((x - x0) / length) * 2 * Math.PI) * tall(x) * size * gap * 0.4]);
      if (points.length > 1) line(points, color, 2);
    };
    let cut = x0; // where something starts to be missing
    while (cut < x1 && level(cut) > 0.97 * before(hz)) cut++;
    for (const [from, to, alpha] of [[x0, xNow, 1], [xNow, x1, 0.28]] as const) {
      c.globalAlpha = whole * alpha * 0.5; // paler than what is still there
      wave(Math.max(from, cut), to, () => before(hz), SUN);
      c.globalAlpha = whole * alpha;
      wave(from, to, level, INK);
    }
    c.globalAlpha = whole;
  });
  if (now < seconds) line([[xNow, high - gap * 0.5], [xNow, low + gap * 0.5]], INK, 2);
}

/** What makes a low sound. The middle of the drum is at x, y. */
export function drum({ c, line }: Pen, x: number, y: number) {
  line([[x - 22, y - 10], [x - 22, y + 12]], INK);
  line([[x + 22, y - 10], [x + 22, y + 12]], INK);
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, y - 10, 22, 7, 0, 0, 7);
  c.moveTo(x + 22, y + 12);
  c.ellipse(x, y + 12, 22, 7, 0, 0, Math.PI);
  c.stroke();
}

/** What makes a rumble: a truck. The middle of its wheels is at x, y. */
export function truck({ c, line }: Pen, x: number, y: number) {
  line([[x - 28, y], [x - 28, y - 28], [x + 8, y - 28], [x + 8, y], [x - 28, y]], INK);
  line([[x + 8, y - 20], [x + 20, y - 20], [x + 28, y - 10], [x + 28, y], [x + 8, y]], INK);
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  for (const wheel of [x - 16, x + 17]) {
    c.beginPath();
    c.arc(wheel, y, 6, 0, 7);
    c.fill();
    c.stroke();
  }
}

/** What makes a high sound: a cymbal on its stand. */
export function cymbal({ c, line }: Pen, x: number, y: number) {
  line([[x, y - 16], [x, y + 18]], INK);
  line([[x - 11, y + 19], [x, y + 10], [x + 11, y + 19]], INK);
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, y - 9, 26, 4.5, -0.14, 0, 7);
  c.fill();
  c.stroke();
  c.beginPath(); // the bell in its middle
  c.arc(x, y - 10, 7, Math.PI - 0.14, -0.14);
  c.fill();
  c.stroke();
}

/** A tree in pale grey. It stands at x, y and is 122 tall at size 1. */
export function tree(pen: Pen, x: number, y: number, size: number) {
  pen.c.fillStyle = LIGHT_GREY;
  pen.c.fillRect(x - 5 * size, y - 75 * size, 10 * size, 75 * size - 1);
  for (const [dx, dy, r] of [[-20, 72, 22], [20, 72, 22], [0, 96, 26]] as const) dot(pen, x + dx * size, y - dy * size, r * size, LIGHT_GREY);
}

/** A bird on a branch at the left of the `tree` at x, y. When it calls, three short lines come out of its beak. */
export function bird(pen: Pen, x: number, y: number, size: number, calls: boolean, color: string) {
  const { c, line } = pen, bx = x - 58 * size, by = y - 74 * size;
  line([[x - 34 * size, by + 9], [bx - 10, by + 9]], INK, 2);
  line([[bx + 8, by], [bx + 19, by - 5]], INK, 2);
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  for (const [dx, dy, wide, tall] of [[0, 1, 11, 7], [-8, -8, 6, 6]] as const) {
    c.beginPath();
    c.ellipse(bx + dx, by + dy, wide, tall, 0, 0, 7);
    c.fill();
    c.stroke();
  }
  line([[bx - 14, by - 10], [bx - 20, by - 7], [bx - 14, by - 5]], INK, 2);
  dot(pen, bx - 9, by - 9, 1.5, INK);
  if (calls) for (const [dx, dy] of [[-1, -0.7], [-1.2, 0], [-1, 0.7]] as const) line([[bx - 18 + 10 * dx, by - 7 + 10 * dy], [bx - 18 + 20 * dx, by - 7 + 20 * dy]], color, 2.5);
}
