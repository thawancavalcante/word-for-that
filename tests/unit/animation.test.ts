import { expect, test } from 'vitest';
import { AIR, anticipationText, crouchBlock, LEAD, onStrip, playLength, pose } from '../../src/demos/anticipation';
import * as arc from '../../src/demos/arc';
import * as easeIn from '../../src/demos/ease-in';
import { easeText, place, SLOWING_FROM, slowing, stripLength } from '../../src/demos/ease-out';
import * as linear from '../../src/demos/linear';
import * as follow from '../../src/demos/follow-through';
import * as idle from '../../src/demos/idle-animation';
import * as jank from '../../src/demos/jank';
import * as keyframe from '../../src/demos/keyframe';
import { speedAt, STEPS, type Place } from '../../src/demos/lib/animation';
import { drawHero } from '../../src/demos/lib/shared';
import * as lines from '../../src/demos/line-drawing';
import * as marquee from '../../src/demos/marquee';
import * as morph from '../../src/demos/morph';
import * as overshoot from '../../src/demos/overshoot';
import * as reveal from '../../src/demos/reveal';
import * as scroll from '../../src/demos/scroll-driven-animation';
import * as secondary from '../../src/demos/secondary-action';
import * as shared from '../../src/demos/shared-element-transition';
import * as spring from '../../src/demos/spring';
import * as stagger from '../../src/demos/stagger';
import * as ticker from '../../src/demos/number-ticker';
import * as origin from '../../src/demos/transform-origin';
import * as tween from '../../src/demos/tween';
import { terms } from './content';

const gapsOf = (at: Place) => Array.from({ length: STEPS }, (_, i) => at((i + 1) / STEPS) - at(i / STEPS));
const gaps = (on: boolean) => gapsOf((t) => place(t, on));

test('the panel covers the whole way with and without ease out', () => {
  for (const on of [true, false]) {
    expect(place(0, on)).toBe(0);
    expect(place(1, on)).toBe(1);
  }
});
test('with ease out each copy is closer to the one before, and without it all are equally far', () => {
  const eased = gaps(true);
  for (let i = 1; i < STEPS; i++) expect(eased[i]!).toBeLessThan(eased[i - 1]!);
  expect(eased[0]! / eased[STEPS - 1]!, 'a clearly visible curve').toBeGreaterThan(8);
  for (const gap of gaps(false)) expect(gap).toBeCloseTo(1 / STEPS);
});
test('ease out is marked exactly where it is slower than the same speed all the way', () => {
  const speed = (t: number) => speedAt((k) => place(k, true), t);
  for (const t of [0.1, 0.3, SLOWING_FROM - 0.01]) expect([speed(t) > 1, slowing(t, true)]).toEqual([true, false]);
  for (const t of [SLOWING_FROM + 0.01, 0.7, 0.95]) expect([speed(t) < 1, slowing(t, true)]).toEqual([true, true]);
  for (const t of [0, 0.5, 1]) expect(slowing(t, false)).toBe(false);
});
test('the strip of time is as long as the value and never leaves the figure', () => {
  expect(stripLength(400)).toBe(stripLength(200) * 2);
  expect(stripLength(800)).toBe(1);
});
test('the ease out text gives the time and says that it is shown slower', () => {
  expect(easeText(300, true)).toBe('Fast, then slower until it stops, in 300 ms. The time between copies is always the same. Shown 4 times slower.');
  expect(easeText(300, false)).toBe('Without it, the panel stops suddenly after 300 ms. The time between copies is always the same. Shown 4 times slower.');
});

test('ease in is ease out backwards: each copy is farther from the one before', () => {
  const eased = gapsOf((t) => easeIn.place(t, true)), out = gaps(true).reverse();
  eased.forEach((gap, i) => expect(gap).toBeCloseTo(out[i]!));
  for (const gap of gapsOf((t) => easeIn.place(t, false))) expect(gap).toBeCloseTo(1 / STEPS);
});
test('ease in marks exactly the part that is slower than the same speed all the way', () => {
  const speed = (t: number) => speedAt((k) => easeIn.place(k, true), t);
  for (const t of [0, 0.2, 0.49]) expect([speed(t) < 1, easeIn.slow(t, true)]).toEqual([true, true]);
  for (const t of [0.51, 0.8, 1]) expect([speed(t) > 1, easeIn.slow(t, true)]).toEqual([true, false]);
  for (const t of [0, 0.5, 1]) expect(easeIn.slow(t, false)).toBe(false);
});

test('linear keeps the same distance and the same speed, and without it both change', () => {
  const even = (t: number) => linear.place(t, true), uneven = (t: number) => linear.place(t, false);
  for (const gap of gapsOf(even)) expect(gap).toBeCloseTo(1 / STEPS);
  for (const t of [0, 0.3, 1]) expect(speedAt(even, t)).toBeCloseTo(1);
  const [first, second, middle] = gapsOf(uneven) as [number, number, number];
  expect(first * 2, 'clearly uneven copies').toBeLessThan(middle);
  expect(second).toBeLessThan(middle);
  expect([uneven(0), uneven(1)]).toEqual([0, 1]);
  for (let t = 0; t <= 1; t += 0.05) expect(speedAt(uneven, t), 'the curve stays under its label').toBeLessThan(2);
});

const VALUES = Array.from({ length: 12 }, (_, i) => 50 + i * 50);

test('he crouches for exactly the chosen time, and only then leaves the ground', () => {
  for (const ms of VALUES) {
    const crouching = (s: number) => pose(LEAD + s, ms, true).crouching;
    expect([crouching(-0.001), crouching(0.001), crouching(ms / 1000 - 0.001), crouching(ms / 1000 + 0.001)], `${ms} ms`).toEqual([false, true, true, false]);
    expect(pose(LEAD + ms / 1000 - 0.001, ms, true)).toMatchObject({ height: 0, depth: 1 });
    expect(pose(LEAD + ms / 1000 + 0.01, ms, true).height).toBeGreaterThan(0);
  }
});
test('the jump is the same at every value and without the crouch', () => {
  for (let s = 0; s <= AIR; s += 0.05) {
    const { height } = pose(LEAD + s, 250, false);
    for (const ms of VALUES) expect(pose(LEAD + ms / 1000 + s, ms, true).height, `${ms} ms, ${s} s in the air`).toBeCloseTo(height);
  }
  expect(pose(LEAD + AIR / 2, 250, false).height).toBeCloseTo(1);
});
test('without anticipation he never crouches', () => {
  for (let u = 0; u < 1.2; u += 0.01) expect(pose(u, 250, false)).toMatchObject({ crouching: false, depth: 0 });
});
test('the marked block is proportional to the time he crouches', () => {
  const width = (ms: number) => crouchBlock(ms).to - crouchBlock(ms).from;
  for (const ms of VALUES) {
    expect(crouchBlock(ms).from).toBe(onStrip(LEAD));
    expect(width(ms) / width(50), `${ms} ms`).toBeCloseTo(ms / 50);
  }
});
test('every play fits the strip of time, so the time mark never stops early', () => {
  for (const ms of VALUES) for (const on of [true, false]) expect(onStrip(playLength(ms, on)), `${ms} ms`).toBeLessThanOrEqual(1);
});
test('the anticipation text says how long he crouches', () => {
  expect(anticipationText(250, true)).toBe('The coyote crouches for 250 ms, then shoots up. Shown 2 times slower.');
  expect(anticipationText(250, false)).toBe('Without it, the coyote goes up from standing, with no warning. Shown 2 times slower.');
});

/** Where a thing turns around, as a distance past its place (1). */
function turns(at: (u: number) => number, end: number) {
  const found: number[] = [], step = 0.002;
  for (let u = step; u < end; u += step) if ((at(u) - at(u - step)) * (at(u + step) - at(u)) < 0) found.push(at(u) - 1);
  return found;
}

test('the card goes past the end once, by the chosen part of the way, and rests at the end', () => {
  for (let value = 10; value <= 40; value += 5) {
    const at = (u: number) => overshoot.place(u, value, true), far = turns(at, 1.2);
    expect(far, `${value}%`).toHaveLength(1);
    expect(far[0]!).toBeCloseTo(value / 100, 3);
    expect([at(0), at(1)]).toEqual([0, expect.closeTo(1)]);
  }
});
test('without overshoot the card never passes the end', () => {
  for (let u = 0; u <= 1.2; u += 0.01) expect(overshoot.place(u, 15, false)).toBeLessThanOrEqual(1);
  expect(overshoot.place(1, 15, false)).toBe(1);
});

const BOUNCES = [30, 40, 50, 60, 70];

test('the spring goes past its place as often as the text says, each time less, and rests by the end', () => {
  for (const bounce of BOUNCES) {
    const at = (u: number) => spring.place(u, bounce, true);
    const seen = turns(at, spring.WHOLE).map(Math.abs).filter((far) => far > 0.012);
    expect(seen, `${bounce}%`).toHaveLength(spring.passes(bounce));
    for (let i = 1; i < seen.length; i++) expect(seen[i]!).toBeLessThan(seen[i - 1]!);
    seen.forEach((far, i) => expect(Math.abs(at(spring.farthestAt(i + 1, bounce)) - 1), `the number ${i + 1} is at a turn`).toBeCloseTo(far, 4));
    expect(at(spring.arrival(bounce))).toBeCloseTo(1);
    expect(Math.abs(at(spring.WHOLE) - 1), 'no jump at the end').toBeLessThan(0.01);
  }
  expect(BOUNCES.map(spring.passes)).toEqual([1, 1, 2, 3, 4]);
});
test('without the spring the box never passes its place', () => {
  for (let u = 0; u <= spring.WHOLE; u += 0.01) expect(spring.place(u, 70, false)).toBeLessThanOrEqual(1);
});
test('the spring text counts the passes', () => {
  expect(spring.springText(30, true)).toBe('With a bounce of 30%, the box goes past its place once, comes back and rests.');
  expect(spring.springText(70, true)).toBe('With a bounce of 70%, the box goes past its place 4 times, each time less, until it rests.');
});

test('the ears and the tail swing forward and back after the stop, and rest when the time is over', () => {
  for (let ms = 100; ms <= 900; ms += 100) {
    const at = (part: number) => follow.lean(follow.STOP + (part * ms) / 1000, ms, true);
    expect([at(-0.5), at(0)], 'behind him while he runs').toEqual([-1, -1]);
    expect(at(0.25)).toBeGreaterThan(0.5);
    expect(at(0.5)).toBeLessThan(-0.3);
    expect(at(1)).toBeCloseTo(0);
    expect(Math.abs(at(0.99)), 'no jump at the end').toBeLessThan(0.01);
  }
});
test('without follow-through the ears and the tail never move', () => {
  for (let u = 0; u < 2; u += 0.05) expect(follow.lean(u, 500, false)).toBe(0);
});
test('the follow-through text gives the time', () =>
  expect(follow.followText(500, true)).toBe('The body stops. The ears and tail keep moving for 500 ms. Shown 2 times slower.'));

test('each card starts the chosen time after the one before, and all are in place at the end', () => {
  for (let wait = 40; wait <= 240; wait += 20) for (const on of [true, false]) {
    for (let card = 1; card < stagger.CARDS; card++) expect(stagger.startOf(card, wait, on) - stagger.startOf(card - 1, wait, on)).toBe(on ? wait : 0);
    for (let card = 0; card < stagger.CARDS; card++) expect(stagger.arrived(stagger.whole(wait, on), card, wait, on)).toBe(1);
  }
});
test('the moves of a stagger overlap at every value of its control, as its prompt says', () => {
  const { min, max } = terms.find((t) => t.id === 'animation/stagger')!.data.control!;
  expect(stagger.MOVE - min, 'ms of overlap').toBeGreaterThan(0);
  expect(stagger.MOVE - max, 'ms of overlap').toBeGreaterThanOrEqual(50);
});

test('the coyote goes through each set pose, and the filled ones lie between them', () => {
  for (const { at, height } of keyframe.KEYS) expect(keyframe.height(at)).toBe(height);
  expect(keyframe.POSES.filter(({ set }) => set).map(({ t }) => t)).toEqual(keyframe.KEYS.map(({ at }) => at));
  for (const { t, set } of keyframe.POSES) if (!set) {
    expect(keyframe.height(t)).toBeGreaterThan(0);
    expect(keyframe.height(t)).toBeLessThan(1);
  }
});

test('the tween shows each frame once and in order, from the first pose to the second', () => {
  for (let value = 1; value <= 19; value += 2) {
    const seen = new Set<number>();
    for (let u = -0.1; u <= tween.MOVE + 0.1; u += 0.001) seen.add(tween.frameAt(u, value, true));
    expect([...seen], `${value}`).toEqual(Array.from({ length: value + 2 }, (_, i) => i));
  }
});
test('without the tween the arm is down for the whole move and then up', () => {
  expect([0, tween.MOVE - 0.001, tween.MOVE].map((u) => tween.frameAt(u, 11, false))).toEqual([0, 0, 1]);
});
test('the tween text says if the frames are enough', () => {
  expect(tween.tweenText(1, true)).toBe('1 frame is made between the two poses. That is not enough: the arm still jumps.');
  expect(tween.tweenText(3, true)).toContain('jumps');
  expect(tween.tweenText(5, true)).toBe('5 frames are made between the two poses. The arm of the gate goes up smoothly.');
});

test('the origin stays still at every size, and the full size is the same with and without it', () => {
  const full = { x: 100, y: 50, w: 300, h: 200 };
  for (const on of [true, false]) {
    for (const size of [origin.FIRST, 0.7, 1]) {
      const at = origin.origin(origin.sized(full, size, on), on), still = origin.origin(full, on);
      expect([at.x, at.y]).toEqual([expect.closeTo(still.x), expect.closeTo(still.y)]);
    }
    expect(origin.sized(full, 1, on)).toEqual(full);
  }
});

/** The area of a shape. It is below 0 when the corners go around the other way, so when the shape has flipped. */
const area = (corners: [number, number][]) =>
  corners.reduce((sum, [x, y], i) => { const [nx, ny] = corners[(i + 1) % corners.length]!; return sum + x * ny - nx * y; }, 0) / 2;

test('the morph starts whole, ends in two bars and never flips on the way', () => {
  const [left, right] = morph.shape(0), [first, second] = morph.shape(1);
  expect([left![1], left![2]], 'the halves of the play mark touch').toEqual([right![0], right![3]]);
  expect(first![1]![0], 'a gap between the bars').toBeLessThan(second![0]![0]);
  for (let k = 0; k <= 1; k += 0.1) for (const half of morph.shape(k)) expect(area(half)).toBeGreaterThan(0.05);
});
test('with morph the row shows shapes between the two, and without it only the two', () => {
  const row = (on: boolean) => Array.from({ length: morph.STAGES }, (_, i) => morph.changed(i / (morph.STAGES - 1), on));
  expect(row(true).filter((k) => k > 0 && k < 1)).toHaveLength(morph.STAGES - 2);
  expect(row(false)).toEqual([0, 0, 1, 1, 1]);
});

test('the shared picture goes from its small place to its big place and keeps its shape', () => {
  const screen = { x: 300, y: 40, w: 250, h: 330 };
  const sides = (at: { x: number; y: number; w: number; h: number }) => [at.x, at.y, at.w, at.h].map((n) => expect.closeTo(n));
  expect(sides(shared.between(screen, 0))).toEqual(sides(shared.small(screen, 2)));
  expect(sides(shared.between(screen, 1))).toEqual(sides(shared.big(screen)));
  for (let part = 0; part <= 1; part += 0.1) {
    const { w, h } = shared.between(screen, part);
    expect(w / h).toBeCloseTo(4 / 3);
  }
  expect(shared.small(screen, 2).y, 'the arrow has room between the two places').toBeGreaterThan(shared.big(screen).y + shared.big(screen).h + 40);
});
test('without the shared element there is nothing between the two screens', () => {
  const seen = (on: boolean) => new Set(Array.from({ length: 60 }, (_, i) => shared.changed(i / 100, on)));
  expect([...seen(false)]).toEqual([0, 1]);
  expect(seen(true).size).toBeGreaterThan(20);
  expect(shared.changed(shared.TAP + shared.MOVE, true), 'the still is the end of the move').toBe(1);
});

test('he breathes by the chosen distance and stands on his feet', () => {
  for (let far = 2; far <= 20; far += 2) {
    const up = idle.lift(far);
    expect(up(24, -28), 'the nose').toEqual([24, -28 - far]);
    expect(up(0, -46), 'the ears').toEqual([0, -46 - far]);
    for (const y of [0, -4, -9]) expect(up(6, y), 'the legs and the belly').toEqual([6, y]);
  }
  expect([idle.breath(0, true), idle.breath(1, true), idle.breath(idle.WHOLE, true)]).toEqual([1, 0, 1]);
});
test('he blinks once, and never moves without the idle animation', () => {
  let blinks = 0;
  for (let u = 0.01; u <= idle.WHOLE; u += 0.01) {
    if (idle.shut(u, true) && !idle.shut(u - 0.01, true)) blinks++;
    expect([idle.breath(u, false), idle.shut(u, false)]).toEqual([0, false]);
  }
  expect(blinks).toBe(1);
  expect(idle.shut(idle.WHOLE, true), 'his eye is open in the still').toBe(false);
});
test('the idle text says when it is too much', () => {
  expect(idle.idleText(8, true)).toBe('Nobody presses a key. The coyote breathes: its head goes up and down by 8 px. It also blinks once.');
  for (let far = 2; far <= 20; far += 2) expect(idle.idleText(far, true).includes('too much')).toBe(far >= idle.TOO_MUCH);
});

test('the middle of the arc is the highest point, and both ends are on the straight line', () => {
  expect([0, 0.5, 1].map((t) => arc.bend(t, true))).toEqual([0, 1, 0]);
  for (let t = 0; t <= 1; t += 0.1) {
    expect(arc.bend(t, true)).toBeLessThanOrEqual(1);
    expect(arc.bend(t, false)).toBe(0);
  }
});

test('the tail wags between the two yellow tails while he walks, and is still without the secondary action', () => {
  const seen = Array.from({ length: 201 }, (_, i) => secondary.wag((i / 200) * secondary.WALK, true));
  expect(Math.max(...seen)).toBeCloseTo(secondary.UP);
  expect(Math.min(...seen)).toBeCloseTo(secondary.DOWN);
  for (let u = 0; u <= secondary.WALK; u += 0.1) expect(secondary.wag(u, false)).toBe(0);
});

test('a change that happens at once has no slower version, so its text does not speak of one', () => {
  for (const text of [shared.sharedText, morph.morphText]) {
    expect(text(true)).toContain('times slower');
    expect(text(false)).not.toContain('slower');
  }
});

test('jank holds the last frame, then lands where the ball would be without it', () => {
  for (const value of [2, 4, 8]) {
    const shown = (on: boolean) => Array.from({ length: jank.FRAMES }, (_, i) => jank.seen(i, value, on));
    const bad = shown(true), even = shown(false);
    expect(new Set(bad).size, 'balls in the picture').toBe(jank.FRAMES - value);
    const steps = bad.slice(1).map((frame, i) => frame - bad[i]!);
    expect(steps.filter((step) => step === 0)).toHaveLength(value);
    expect(Math.max(...steps)).toBe(value + 1);
    expect(even).toEqual(even.map((_, i) => i));
    expect(bad.at(-1)).toBe(even.at(-1));
    expect(jank.jankText(value, true)).toContain(`${value} frames`);
  }
});

test('the reveal shows part of the picture at the start and halfway, and without it nothing until all of it', () => {
  const parts = (on: boolean) => reveal.MOMENTS.map(([, t]) => reveal.uncovered(t, on));
  const [start, half, end] = parts(true);
  expect(start).toBeGreaterThan(0.1);
  expect(half).toBeCloseTo(0.5);
  expect(end).toBe(1);
  expect(parts(false)).toEqual([0, 0, 1]);
});

test('the marquee repeats its words, and every speed ends on the same still', () => {
  const row = (on: boolean) => Array.from({ length: marquee.PLACES }, (_, place) => marquee.wordAt(place, on));
  expect(row(true)).toEqual(['TODAY', 'WARM', 'BREAD', 'TODAY']);
  expect(row(false)).toEqual(['', 'WARM', 'BREAD', 'TODAY']);
  expect([-3, -2, -1].map((place) => marquee.wordAt(place, true))).toEqual(row(true).slice(0, 3));
  for (const speed of [40, 80, 240]) {
    expect(marquee.ahead(marquee.RUN, speed, true)).toBe(0);
    expect(marquee.ahead(1, speed, true) - marquee.ahead(2, speed, true), 'the way in one second').toBe(speed);
    expect(marquee.ahead(1, speed, false)).toBe(0);
  }
});

test('the line drawing follows the lines of the coyote', () => {
  const corners: string[] = [];
  const c = new Proxy({} as Record<string, unknown>, {
    get: (own, key) => own[key as string] ?? ((...at: number[]) => { if (key === 'lineTo' || key === 'moveTo') corners.push(`${at}`); }),
  });
  drawHero(c as unknown as CanvasRenderingContext2D, { x: 0, y: 0, vx: 0, vy: 0, on: true }, '#000');
  const [head, , , ...legs] = lines.STROKES;
  for (const at of head!.slice(0, 6)) expect(corners, 'head').toContain(`${at}`);
  for (const leg of legs) expect(corners, 'foot').toContain(`${leg[1]}`);
});
test('the drawn part and the part still to come are the whole outline, at every moment', () => {
  const long = (pieces: [number, number][][]) => pieces.flatMap((p) => p.slice(1).map((b, i) => Math.hypot(b[0] - p[i]![0], b[1] - p[i]![1]))).reduce((a, b) => a + b, 0);
  for (let t = 0; t <= 1; t += 0.05) {
    const tip = lines.drawn(t, true) * lines.LENGTH;
    expect(long(lines.piece(0, tip))).toBeCloseTo(tip);
    expect(long(lines.piece(tip, lines.LENGTH))).toBeCloseTo(lines.LENGTH - tip);
  }
  expect(lines.drawn(1, true)).toBe(1);
  for (const on of [true, false]) expect(lines.momentText(lines.MOMENTS[0]!, on), 'the place is empty at first').toBe('0 s: empty');
  expect(lines.MOMENTS.slice(1).map((m) => lines.momentText(m, true))).toEqual(['0.8 s', '1.3 s', '2 s']);
  expect([0, 0.3, 0.6, 1].map((t) => lines.drawn(t, false)), 'without it, all at once').toEqual([0, 0, 1, 1]);
});

test('the number ticker starts at 0, only goes up and stops exactly at the value', () => {
  for (const ms of [500, 2000, 5000]) {
    expect([ticker.counted(0, ms, true), ticker.counted(ms, ms, true), ticker.counted(ms * 2, ms, true)]).toEqual([0, ticker.TARGET, ticker.TARGET]);
    for (let t = 0.1; t <= 1; t += 0.1) expect(ticker.counted(t * ms, ms, true)).toBeGreaterThan(ticker.counted((t - 0.1) * ms, ms, true));
    expect(ticker.counted(0, ms, false), 'without it, there at once').toBe(ticker.TARGET);
  }
});
test('the wheels show every number on the way', () => {
  const shown = (n: number) => [2, 1, 0].map((wheel) => ticker.digit(ticker.turned(n, wheel), wheel)).join('');
  for (let n = 0; n <= ticker.TARGET; n++) expect(shown(n)).toBe(`${n}`);
  expect(ticker.turned(19.5, 1), 'the tens turn with the ones from 19 to 20').toBe(1.5);
});

test('the page is scrolled down, back and down again, and ends at the value', () => {
  const end = scroll.PLAY;
  for (let value = 10; value <= 100; value += 10) {
    const path = Array.from({ length: 101 }, (_, i) => scroll.scrolled((i / 100) * end, value));
    expect(path[0]).toBe(0);
    expect(path[100]).toBeCloseTo(value / 100);
    expect(Math.max(...path), 'never further than the value').toBeCloseTo(value / 100);
    expect(path.some((p, i) => i > 0 && p < path[i - 1]! - 1e-3), 'goes back').toBe(true);
    expect(path.some((p, i) => i > 0 && p > 0 && p === path[i - 1]), 'stops').toBe(true);
  }
});
test('he walks as far as the page is scrolled, and without it he stands still', () => {
  for (const page of [0, 0.1, 0.6, 1]) expect([scroll.walked(page, true), scroll.walked(page, false)]).toEqual([page, 0]);
});
