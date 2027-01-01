import { expect, test } from 'vitest';
import { arrow } from '../../src/demos/lib/arrow';
import { INK, SUN, type Pen } from '../../src/demos/lib/shared';
import { soundBar } from '../../src/demos/lib/sound';
import { timeStrip } from '../../src/demos/lib/time';

type Point = [number, number];

/** A pen that remembers its lines and its filled rectangles. */
function recorder(px = 1, moving = false) {
  const lines: { points: Point[]; width?: number; dash?: number[] }[] = [], rects: number[][] = [];
  const c = { fillStyle: '', fillRect: (...at: number[]) => rects.push(at) };
  const pen = { c, px, moving, line: (points: Point[], _: string, width?: number, dash?: number[]) => lines.push({ points, width, dash }) };
  return { pen: pen as unknown as Pen, lines, rects };
}

test.each<[string, Point, Point[]]>([
  ['right', [50, 0], [[42, 7], [50, 0], [42, -7]]],
  ['left', [-50, 0], [[-42, -7], [-50, 0], [-42, 7]]],
  ['down', [0, 50], [[-7, 42], [0, 50], [7, 42]]],
  ['up', [0, -50], [[7, -42], [0, -50], [-7, -42]]],
])('an arrow that goes %s has its head at the end, open to where it comes from', (_, tip, head) => {
  const { pen, lines } = recorder();
  arrow(pen, [[0, 0], tip], SUN, { dash: [2, 6] });
  expect(lines[0]).toMatchObject({ points: [[0, 0], tip], dash: [2, 6] });
  lines[1]!.points.flat().forEach((n, i) => expect(n).toBeCloseTo(head.flat()[i]!));
  expect(lines[1]!.dash, 'the head is never dashed').toBeUndefined();
});

test('the strip of time marks a piece in yellow, or one moment in black when the piece has no length', () => {
  const strip = { x0: 40, x1: 600, y: 360, now: 90 };
  const piece = recorder(), moment = recorder();
  timeStrip(piece.pen, { ...strip, from: 100, to: 180 });
  expect(piece.rects).toEqual([[40, 359, 60, 2], [180, 359, 420, 2], [100, 351, 80, 18]]); // the line before it and after it, then the piece
  expect(piece.lines).toEqual([]);
  timeStrip(moment.pen, { ...strip, from: 100, to: 100 });
  expect(moment.rects).toEqual([[40, 359, 60, 2], [100, 359, 500, 2]]);
  expect(moment.lines[0]).toMatchObject({ points: [[100, 351], [100, 369]], width: 5 });
});

test('a yellow piece at an end of the strip of time has no line beside it', () => {
  const { pen, rects, lines } = recorder(1.65);
  timeStrip(pen, { x0: 40, x1: 600, y: 360, from: 40, to: 600, now: 0 });
  expect([...rects.filter(([, , wide]) => wide), ...lines]).toEqual([[40, 351, 560, 18]]);
});

test('the strip of time shows the marker of the moment only while playing', () => {
  const strip = { x0: 40, x1: 600, y: 360, from: 100, to: 180, now: 90 };
  const still = recorder(), playing = recorder(1, true), mark = [[90, 348], [90, 372]];
  timeStrip(still.pen, strip);
  timeStrip(playing.pen, strip);
  expect(still.lines.map((l) => l.points)).not.toContainEqual(mark);
  expect(playing.lines.map((l) => l.points)).toContainEqual(mark);
});

test('the head of an arrow grows with its line, and `from` turns it on a curve', () => {
  const back = (width: number, px = 1) => {
    const { pen, lines } = recorder(px);
    arrow(pen, [[0, 0], [90, 0]], SUN, { width });
    return 90 - lines[1]!.points[0]![0];
  };
  expect(back(2)).toBeCloseTo(8);
  expect(back(4)).toBeCloseTo(14);
  expect(back(4, 1.65)).toBeCloseTo(14 * 1.65 * 0.8);
  const { pen, lines } = recorder();
  arrow(pen, [[0, 0], [50, 0]], SUN, { from: [50, -90] });
  lines[1]!.points.flat().forEach((n, i) => expect(n).toBeCloseTo([43, -8, 50, 0, 57, -8][i]!));
});

test('a bar that has not played yet is fainter than what it is drawn in, and leaves that as it was', () => {
  const seen: number[] = [];
  const c = { globalAlpha: 0.5, fillStyle: '', fillRect: () => seen.push(c.globalAlpha) };
  for (const played of [true, false]) soundBar({ c } as unknown as Pen, 0, 0, 5, 20, INK, played);
  expect(seen).toEqual([0.5, 0.5 * 0.28]);
  expect(c.globalAlpha).toBe(0.5);
});
