import { expect, test } from 'vitest';
import { accelerationText, way } from '../../src/demos/acceleration';
import { camera, cameraText, heroHeight, sees } from '../../src/demos/camera-smoothing';
import { PLACES, run } from '../../src/demos/checkpoint';
import { body, CLIP, cornerText, jump, passes, SCALES, THICK } from '../../src/demos/corner-correction';
import { crosses, dashText, endAt, place } from '../../src/demos/dash';
import { deltaText, frames, RATES, RUN, step } from '../../src/demos/delta-time';
import { angleAt, ENEMIES, seen, viewText } from '../../src/demos/field-of-view';
import { BLOCK, LEVEL, PIT, tryJump } from '../../src/demos/grayboxing';
import { attack, hitboxText } from '../../src/demos/hitbox';
import { faded, flashes, framesText, hits } from '../../src/demos/invincibility-frames';
import { bufferText, counts, EARLY, spot } from '../../src/demos/jump-buffering';
import { knockbackText, layout, pushed } from '../../src/demos/knockback';
import { GOAL, GRID, pathText, shortest, START, straight } from '../../src/demos/pathfinding';
import { COLUMNS, HIGHEST, level, WIDEST } from '../../src/demos/procedural-generation';
import { hitsOf, raycastText, THINGS } from '../../src/demos/raycast';
import { POST, scene } from '../../src/demos/state-machine';
import { MAP, PIECES, squares, tilemapText } from '../../src/demos/tilemap';
import { height, heightText, holds, inAir, topAt } from '../../src/demos/variable-jump-height';
import { HALF, noticedAt, visionText } from '../../src/demos/vision-cone';
import { clearOf } from '../../src/demos/lib/game-dev';
import { pageValue, pageValues } from '../../src/lib/prompt';
import { terms } from './content';

const term = (slug: string) => terms.find((t) => t.id === `game-dev/${slug}`)!.data;
/** Every value of the control of a term, and the numbers its tips suggest. "1,200 ms" is 1200. */
const number = (text: string) => parseFloat(text.replaceAll(',', ''));
const values = (slug: string) => pageValues(term(slug).control!).map(number);
const tips = (slug: string) => term(slug).adjust!.map((tip) => number(tip.match(/like ([\d,]+)/)![1]!));

test('the early press counts only when it is remembered until he lands, and the text agrees', () => {
  for (const ms of values('jump-buffering')) {
    const text = bufferText(ms, true);
    expect(counts(ms, true), `${ms} ms`).toBe(ms >= EARLY);
    expect(text).toContain(pageValue(ms, { unit: 'ms' }));
    expect(text.includes('does not jump'), text).toBe(ms < EARLY);
    expect(counts(ms, false)).toBe(false);
  }
});
test('the jump buffering tips and the default make him jump as he lands', () => {
  for (const ms of [...tips('jump-buffering'), term('jump-buffering').control!.default]) expect(bufferText(ms, true)).toContain('the coyote jumps as soon as it lands');
});
test('both runs are the same until he lands, and then only the remembered press leaves the ground', () => {
  for (let t = 0; t < 0.6; t += 0.05) expect(spot(t, true)).toEqual(spot(t, false));
  expect(spot(0.9, true)).toMatchObject({ air: true, height: 1 });
  expect(spot(0.9, false)).toMatchObject({ air: false, height: 0 });
  expect(spot(0.9, false).far, 'he stops at the block').toBeLessThan(spot(0.9, true).far);
});

test('a bigger hitbox hits from further away, and a small one never reaches the enemy', () => {
  const sizes = values('hitbox');
  expect(sizes.filter((size) => !attack(size, true).hit)).toEqual([20, 30, 40, 50, 60, 70]);
  const gaps = sizes.filter((size) => attack(size, true).hit).map((size) => attack(size, true).gap);
  gaps.slice(1).forEach((gap, i) => expect(gap).toBeGreaterThan(gaps[i]!));
  expect(attack(100, true).gap, 'as big as the sword').toBeCloseTo(0);
  for (const size of sizes) {
    expect(attack(size, false)).toMatchObject({ hit: false });
    expect(attack(size, true).x, 'he moves forward').toBeGreaterThan(28);
  }
});
test('the hitbox text says what the picture shows at every size', () => {
  for (const size of values('hitbox')) {
    const text = hitboxText(size, true), { hit, gap } = attack(size, true);
    expect(text).toContain(`At ${size}%`);
    expect(text.includes('no hit'), text).toBe(!hit);
    if (hit) expect(text.includes('arrives'), text).toBe(gap >= 0 && gap <= 20);
  }
  expect(hitboxText(100, true)).toContain('just as the sword arrives');
  for (const size of [...tips('hitbox'), term('hitbox').control!.default]) expect(hitboxText(size, true)).toContain('the hit counts');
});

test('a longer hold always jumps higher, and without the effect a tap jumps as high as a hold', () => {
  const tops = values('variable-jump-height').map((ms) => height(topAt(ms / 1000), ms / 1000));
  expect(tops[0]).toBeCloseTo(1);
  tops.slice(1).forEach((top, i) => expect(top).toBeGreaterThan(tops[i]!));
  for (const ms of values('variable-jump-height')) {
    const { tap, held } = holds(ms, true);
    expect(tap).toBe(0);
    expect(height(inAir(held), held), 'he lands').toBeCloseTo(0);
    expect(height(topAt(held) - 0.01, held)).toBeLessThan(height(topAt(held), held));
    expect(holds(ms, false)).toEqual({ tap: held, held });
    expect(heightText(ms, true)).toContain(pageValue(ms, { unit: 'ms' }));
  }
  for (const ms of [...tips('variable-jump-height'), 200]) expect(heightText(ms, true)).not.toContain('flying');
});

test('a dash crosses the gap or he falls inside it, and the text agrees', () => {
  expect(values('dash').filter((px) => !crosses(px))).toEqual([20, 40, 60]);
  for (const px of [0, ...values('dash')]) {
    const end = place(endAt(px), px);
    if (crosses(px)) expect(end).toMatchObject({ drop: 0, state: 'land', x: px });
    else {
      expect(end.drop).toBeGreaterThan(70);
      expect(end.x + 29, 'his nose does not enter the wall').toBeLessThanOrEqual(90);
    }
    expect(dashText(px, true).includes('too short')).toBe(!crosses(px));
  }
  for (const px of [...tips('dash'), 100]) expect(dashText(px, true)).toContain('across the gap');
});

test('the push starts fast and slows down, and the longest one fits at every width', () => {
  const steps = [0, 0.25, 0.5, 0.75, 1].map(pushed).map((p, i, all) => p - (all[i - 1] ?? 0)).slice(1);
  steps.slice(1).forEach((step, i) => expect(step).toBeLessThan(steps[i]!));
  for (let width = 278; width <= 660; width++) {
    const small = width < 430, W = small ? 460 : 640, { k, hero, enemy } = layout(W, small, W / width);
    expect(hero - 25 * k, `${width} px`).toBeGreaterThan(3);
    expect(enemy + (140 * W) / width + 22 * k, `${width} px`).toBeLessThan(W - 3);
  }
  for (const px of values('knockback')) expect(knockbackText(px, true)).toContain(`${px} px`);
  for (const px of [...tips('knockback'), 60]) expect(knockbackText(px, true)).toContain('stops softly');
});

test('he blinks at a safe speed, and is there again when the play ends', () => {
  expect(flashes).toBeLessThanOrEqual(3);
  expect([0, 120, 230].map(faded)).toEqual([false, true, false]);
  for (const ms of values('invincibility-frames')) {
    const since = 950 - hits(ms, true).at(-1)!;
    if (since < ms) expect(faded(since), `${ms} ms`).toBe(false);
  }
});
test('a path ends before the coyote, but reaches his feet from below', () => {
  const fall = (t: number): [number, number] => [100 * t, 100 * t];
  expect(clearOf(fall, 0, 1, 100, 100, 1)).toBeCloseTo(0.71, 1);
  expect(clearOf((t) => [100, 100 - 100 * t], 0, 1, 100, 0, 1)).toBe(1);
});
test('invincibility skips the hits inside it, and the text counts the lost hearts', () => {
  expect(hits(1000, false)).toHaveLength(4);
  const lost = values('invincibility-frames').map((ms) => hits(ms, true).length);
  expect(lost).toEqual([4, 4, 4, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  for (const ms of values('invincibility-frames')) {
    const n = hits(ms, true).length;
    expect(framesText(ms, true)).toContain(n === 1 ? 'only 1 heart' : `${n} hearts`);
  }
  for (const ms of [...tips('invincibility-frames'), 1000]) expect(framesText(ms, true)).toMatch(/only 1 heart\. Shown/);
});

test('the camera stays behind by the chosen time, on a calmer path, and the text says when he leaves the picture', () => {
  const sway = (ms: number) => {
    const heights = Array.from({ length: 66 }, (_, i) => camera(1 + i / 100, ms).height);
    return Math.max(...heights) - Math.min(...heights);
  };
  const all = values('camera-smoothing');
  expect(camera(1.1, 0)).toEqual({ behind: 0, height: heroHeight(1.1) });
  all.slice(1).forEach((ms, i) => {
    expect(sway(ms), `${ms} ms`).toBeLessThan(sway(all[i]!));
    expect(camera(1, ms).behind).toBeGreaterThan(camera(1, all[i]!).behind);
    expect(cameraText(ms, true).includes('too far')).toBe(sees(ms) !== 'all');
  });
  expect(sees(800)).toBe('nothing');
  for (const ms of [...tips('camera-smoothing'), 300]) expect(cameraText(ms, true)).toContain('calmer');
});

test('he falls into the pit, and starts again at the flag or at the start', () => {
  const end = (on: boolean) => run(9, on), at = (state: string, on: boolean) => Array.from({ length: 400 }, (_, i) => run(i / 100, on)).find((p) => p.state === state)!;
  for (const on of [true, false]) {
    expect(at('fall', on).x, 'he falls at the edge').toBeGreaterThanOrEqual(PLACES.edge - 3);
    expect(Math.max(...Array.from({ length: 400 }, (_, i) => run(i / 100, on).x)), 'he never reaches the other side').toBeLessThan(PLACES.wall - 40);
    expect(end(on)).toMatchObject({ drop: 0, state: 'again' });
  }
  expect(end(true).x).toBeGreaterThan(PLACES.flag);
  expect(end(true).x).toBeLessThan(PLACES.edge);
  expect(end(false).x).toBe(PLACES.start);
});

test('the level uses only the pieces of the set, and ends with the one that the text counts', () => {
  expect(new Set(MAP.map((row) => row.length)).size).toBe(1);
  expect(new Set(MAP.join('').replaceAll('.', ''))).toEqual(new Set(PIECES));
  expect(squares.at(-1)!.piece).toBe('G');
  expect(tilemapText(true)).toContain(`used ${MAP.join('').split('G').length - 1} times`);
});

test('the line stops at the closest thing at every angle, and the text names it', () => {
  const first = values('raycast').map((angle) => hitsOf(angle)[0]?.name);
  expect(first).toEqual([...Array(5).fill('wall'), ...Array(3).fill('ceiling'), ...Array(4).fill(undefined)]);
  for (const angle of values('raycast')) {
    const [hit, ...behind] = hitsOf(angle), text = raycastText(angle, true);
    expect(text).toContain(hit ? `hits is the ${hit.name}` : 'hits nothing');
    for (const next of behind) expect(next.far, `${angle} degrees`).toBeGreaterThan(hit!.far);
    if (hit) { // small steps along the line: nothing is in the way before the hit
      const inside = (far: number) => THINGS.some(({ x, y, w, h }) => {
        const a = 134 + Math.cos((angle * Math.PI) / 180) * far, b = 288 - Math.sin((angle * Math.PI) / 180) * far;
        return a > x && a < x + w && b > y && b < y + h;
      });
      for (let far = 0; far < hit.far - 0.5; far++) expect(inside(far)).toBe(false);
      expect(inside(hit.far + 0.5)).toBe(true);
    }
  }
  const names = (angle: number) => hitsOf(angle).map((hit) => hit.name);
  expect(names(term('raycast').control!.default), 'the enemy is on the same line, behind the wall').toEqual(['wall', 'enemy']);
  expect(names(20), 'the line passes over the enemy').not.toContain('enemy');
});

test('the route goes from square to square, never through a wall, and no route is shorter', () => {
  const route = shortest(), wall = ([x, y]: readonly [number, number]) => GRID[y]![x] === '#';
  expect(route[0]).toEqual(START);
  expect(route.at(-1)).toEqual(GOAL);
  expect(route.filter(wall)).toEqual([]);
  route.slice(1).forEach(([x, y], i) => expect(Math.abs(x - route[i]![0]) + Math.abs(y - route[i]![1])).toBe(1));
  // Another way to count: how many squares can be reached in n steps, until the coyote is one of them.
  let reached = new Set([`${START}`]), steps = 0;
  while (!reached.has(`${GOAL}`) && steps < 100) {
    steps++;
    reached = new Set([...reached].flatMap((at) => {
      const [x, y] = at.split(',').map(Number) as [number, number];
      return [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => '.EC'.includes(GRID[b!]?.[a!] ?? '#')).map(String);
    }));
  }
  expect(route).toHaveLength(steps + 1);
  expect(pathText(true)).toContain(`${steps} steps`);
});
test('without pathfinding the enemy stops in front of the first wall', () => {
  const [x, y] = straight().at(-1)!;
  expect(y).toBe(START[1]);
  expect(GRID[y]![x + 1]).toBe('#');
});

test('he gains speed until the chosen time, and then keeps the distance to the other coyote', () => {
  const speed = (t: number, ms: number) => (way(t + 1e-4, ms) - way(t - 1e-4, ms)) / 2e-4;
  for (const ms of values('acceleration')) {
    if (ms) expect(speed(ms / 2000, ms), 'half of the time, half of the speed').toBeCloseTo(0.5);
    for (const t of [ms / 1000 + 0.01, 1]) {
      expect(speed(t, ms), `${ms} ms`).toBeCloseTo(1);
      expect(way(t, 0) - way(t, ms)).toBeCloseTo(ms / 2000);
    }
    expect(accelerationText(ms, true)).toContain(pageValue(ms, { unit: 'ms' }));
  }
  for (const ms of [...tips('acceleration'), 200]) expect(accelerationText(ms, true)).not.toContain('heavy');
});

test('he passes the corner only when the limit is big enough, and no part of him enters the block', () => {
  for (const [top, scale] of [[90, SCALES.small], [118, SCALES.big], [185, SCALES.big]] as const) for (const past of [true, false]) { // 320, 430 and 1920 px
    const { nose, head } = body(scale);
    let highest = 0;
    for (let t = 0; t <= 0.78; t += 0.002) {
      const { x, y } = jump(t, top, past, scale);
      highest = Math.max(highest, y);
      const under = y + head > top - THICK + 0.01 && y < top - 0.01; // as high as the block
      if (under) expect(x + nose, `${t} s, block at ${top}`).toBeLessThanOrEqual(0.01);
    }
    expect(jump(0.78, top, past, scale)).toMatchObject({ y: past ? top : 0, air: false });
    expect(highest > top).toBe(past);
  }
  for (const px of values('corner-correction')) {
    expect(passes(px, true)).toBe(px >= CLIP);
    expect(cornerText(px, true)).toContain(pageValue(px, { unit: 'px' }));
    expect(cornerText(px, true).includes('the coyote falls')).toBe(px < CLIP);
  }
  for (const px of [...tips('corner-correction'), 16]) expect(cornerText(px, true)).toContain('the jump goes on');
});

test('a wider angle never shows fewer enemies, and the tips and the default cut none', () => {
  const all = values('field-of-view').map(seen);
  all.slice(1).forEach(({ whole }, i) => expect(whole).toBeGreaterThanOrEqual(all[i]!.whole));
  expect(all.at(-1)).toEqual({ whole: ENEMIES.length, cut: 0 });
  const [wide, narrow] = tips('field-of-view');
  expect([narrow!, 70, wide!].map(seen)).toEqual([{ whole: 2, cut: 0 }, { whole: 2, cut: 0 }, { whole: 4, cut: 0 }]);
  expect(seen(24)).toEqual({ whole: 0, cut: 0 });
  for (const angle of values('field-of-view')) expect(viewText(angle, true)).toContain(`angle. At ${angle}°`);
  expect(viewText(40, true)).toContain('sees only a part of 2 enemies.');
});
test('the slice of the camera opens from nothing to exactly the angle of the control', () => {
  for (const degrees of values('field-of-view')) {
    expect(angleAt(0, degrees, true)).toBe(0);
    expect(angleAt(0.4, degrees, true)).toBeCloseTo(degrees / 2);
    expect(angleAt(0.8, degrees, true)).toBe(degrees);
  }
});

test('he reaches the block after it moved, and falls between the ground and the block before', () => {
  expect(tryJump(9, true)).toEqual([BLOCK.moved + BLOCK.wide / 2, 0]);
  expect(tryJump(9, false)[1]).toBeCloseTo(-PIT);
  const half = 0.75; // of his length, in squares
  for (let t = 0; t < 0.7; t += 0.01) {
    const [x, high] = tryJump(t, false);
    if (high > -0.01) continue;
    expect(x - half, 'he does not enter the ground').toBeGreaterThan(LEVEL.edge);
    expect(x + half, 'he does not enter the block').toBeLessThan(BLOCK.first);
  }
});

test('every level follows the two rules, two levels together are different, and a seed brings its level back', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const columns = level(seed), tops = columns.filter((high) => high !== null);
    expect(columns).toHaveLength(COLUMNS);
    expect(columns.map((high) => (high === null ? ' ' : 'x')).join(''), `level ${seed}`).not.toContain(' '.repeat(WIDEST + 1));
    tops.slice(1).forEach((high, i) => expect(Math.abs(high - tops[i]!), `level ${seed}`).toBeLessThanOrEqual(1));
    expect(Math.max(...tops)).toBeLessThanOrEqual(HIGHEST);
    expect(columns, 'both rules can be seen').toContain(null);
    expect(new Set(tops).size).toBeGreaterThan(1);
    expect(columns).not.toEqual(level(seed + 1));
    expect(columns).toEqual(level(seed));
  }
});

test('the guard goes through the modes in the order of the arrows, never jumps, and stays at his post in patrol', () => {
  const modes: string[] = [];
  let before = scene(0);
  for (let t = 0; t < 3.75; t += 0.01) {
    const now = scene(t);
    if (modes.at(-1) !== now.mode) modes.push(now.mode);
    expect(Math.abs(now.guard - before.guard), `${t} s`).toBeLessThan(0.02);
    expect(Math.abs(now.coyote - before.coyote), `${t} s`).toBeLessThan(0.02);
    expect(now.guard - now.coyote, 'he never reaches the coyote').toBeGreaterThan(0.2);
    if (now.mode === 'patrol') {
      expect(now.guard).toBeGreaterThanOrEqual(POST.left - 1e-9);
      expect(now.guard).toBeLessThanOrEqual(POST.right);
    }
    before = now;
  }
  expect(modes).toEqual(['return', 'patrol', 'chase']);
});

test('the nose of the coyote is on the edge of the cone when he is noticed, and he never stands in the guard', () => {
  for (const [px, k] of [[460 / 278, 1.25], [460 / 348, 1.25], [640 / 430, 1.5], [0.7, 1.5]] as const) {
    let before = 0;
    for (const value of values('vision-cone')) {
      const x = noticedAt(value * px, k), nose = [-x - 25 * k, 13 * k] as const;
      expect(Math.hypot(...nose), `${value} px`).toBeCloseTo(value * px);
      expect(Math.atan2(nose[1], nose[0]), 'inside the angle').toBeLessThanOrEqual(HALF);
      expect(nose[0], 'free of the guard').toBeGreaterThan(13 * k);
      expect(x).toBeLessThan(before);
      before = x;
      expect(visionText(value, true)).toContain(`reaches ${value} px.`);
    }
  }
});

test('with delta time both computers bring him equally far at every shared frame, without it the slow one only half as far', () => {
  const way = (t: number, rate: number, on: boolean) => frames(t, rate) * step(rate, on);
  for (let n = 1; n / RATES.slow <= RUN + 1e-9; n++) {
    const t = n / RATES.slow;
    expect(way(t, RATES.slow, true), `${t} s`).toBeCloseTo(way(t, RATES.fast, true));
    expect(way(t, RATES.slow, false), `${t} s`).toBeCloseTo(way(t, RATES.fast, false) / 2);
  }
  for (const on of [true, false]) expect(way(RUN, RATES.fast, on), 'the whole way').toBeCloseTo(1);
  expect(deltaText(true), 'the figure writes ms').toContain('1,000 ms is one second');
});
