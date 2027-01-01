import { expect, test } from 'vitest';
import { blendText, LENGTH as TOGETHER, lights } from '../../src/demos/additive-blending';
import { BOXES, occlusionText, place, shade, SIDES } from '../../src/demos/ambient-occlusion';
import { COLUMNS, edgeText, HILL, layout as edgeLayout, ROWS, shade as squareShade, SPOT as EDGE } from '../../src/demos/anti-aliasing';
import { bloomText, light, reach, washes } from '../../src/demos/bloom';
import { blurText, exposure, FRAMES, layout, row } from '../../src/demos/motion-blur';
import { aberrationText, growth, layout as splitLayout } from '../../src/demos/chromatic-aberration';
import { AWAY, blurAt, focusText, layout as focusLayout, range } from '../../src/demos/depth-of-field';
import { dissolveText, dotAt, noise, ranks } from '../../src/demos/dissolve';
import { CLOSE, colorAt, ditherText, layout as ditherLayout, LIGHTS, limit, sky } from '../../src/demos/dithering';
import { grainText, LAST, layout as grainLayout, LENGTH, pattern, shift } from '../../src/demos/film-grain';
import { coat, fogText } from '../../src/demos/fog';
import { cover, layout as raysLayout, raysText } from '../../src/demos/god-rays';
import { bend, hazeText, layout as hazeLayout, LENGTH as HAZE } from '../../src/demos/heat-haze';
import { CYCLE, END as LAST_HIT, flash, flashText, flight, sinceHit, SLOW } from '../../src/demos/hit-flash';
import { flareText, LENGTH as SUNSHINE, rings, sunAt } from '../../src/demos/lens-flare';
import { direction, extra, layout as wallLayout, LENGTH as LIGHT, lightAt, WALL, wallText } from '../../src/demos/normal-map';
import { outlineText, shelves } from '../../src/demos/outline';
import { parallaxText, speed } from '../../src/demos/parallax';
import { edge, rimText } from '../../src/demos/rim-light';
import { LIFE, particlesText, spark } from '../../src/demos/particles';
import { FRAMES as SHEET, frameAt, layout as sheetLayout, LENGTH as RUN, pieceAt, poseTime, runText } from '../../src/demos/sprite-sheet';
import { angle, END, layout as trailLayout, PAUSE, SWING, swept, trailText } from '../../src/demos/trail';
import { darkness, layout as vignetteLayout, tooDark, vignetteText } from '../../src/demos/vignette';
import { SPOT } from '../../src/demos/lib/visual-effects';

const all = Array.from({ length: 150 }, (_, i) => i);

test('every spark is there from the start to the middle of the burst, and none after its end', () => {
  for (const i of all) {
    for (const t of [0, 0.1, LIFE / 2]) expect(spark(i, t), `spark ${i} at ${t} s`).not.toBeNull();
    expect(spark(i, -0.01)).toBeNull();
    expect(spark(i, LIFE)).toBeNull();
  }
});
test('a spark flies the same path every time, and no two are alike', () => {
  for (const i of all) expect(spark(i, 0.4)).toEqual(spark(i, 0.4));
  expect(new Set(all.map((i) => JSON.stringify(spark(i, 0.4)))).size).toBe(150);
});
test('sparks shrink, fall and stay inside the figure', () => {
  for (const i of all) {
    const path = Array.from({ length: 80 }, (_, k) => spark(i, k / 100)).filter((s) => s !== null);
    path.slice(1).forEach((s, k) => expect(s.r).toBeLessThan(path[k]!.r));
    expect(path.at(-1)!.y).toBeLessThan(Math.max(...path.map((s) => s.y)));
    for (const { x, y } of path) {
      expect(Math.abs(x)).toBeLessThanOrEqual(1);
      expect(y).toBeLessThanOrEqual(1);
    }
  }
});
test('even the fewest sparks fly to both sides', () => {
  const sides = all.slice(0, 5).map((i) => Math.sign(spark(i, 0.2)!.x));
  expect(new Set(sides).size).toBe(2);
});
test('the particles text gives the number', () => {
  expect(particlesText(40, true)).toBe('40 sparks fly out, fall, shrink and disappear in 0.8\u00a0s. Shown 3 times slower.');
  expect(particlesText(40, false)).toMatch(/^Without them, the explosion is one flat picture/);
});

test('bloom of 0% spreads no light', () => {
  expect(reach(0)).toBe(0);
  expect(light(0, 0)).toBe(0);
});
test('each step of bloom reaches further and is stronger, and the light fades to nothing', () => {
  for (let v = 10; v <= 100; v += 10) {
    expect(reach(v)).toBeGreaterThan(reach(v - 10));
    for (const d of [0, 0.15, 0.4]) expect(light(v, d)).toBeGreaterThan(light(v - 10, d));
    expect(light(v, reach(v))).toBe(0);
    expect(light(v, 0.1)).toBeLessThan(light(v, 0));
  }
});
test('the bloom text says that the light washes over things only when it is strong at the coyote', () => {
  for (let v = 0; v <= 100; v += 10) {
    expect(washes(v), `${v}%`).toBe(v >= 80);
    expect(bloomText(v, true).includes('washes over')).toBe(v >= 80);
  }
});
test('the bloom text says when no light spreads', () => {
  expect(bloomText(0, true)).toBe('At 0%, no light spreads: the lamp has a hard edge, like a white sticker.');
  expect(bloomText(50, true)).toContain('At 50%, a soft light spreads');
  expect(bloomText(100, true)).toContain('At 100%, the light is so strong');
  expect(bloomText(50, false)).toMatch(/^Without it/);
});

test('the ball moves by the chosen part of the gap, and at 100% each smear starts where the last one ended', () => {
  for (const small of [false, true]) {
    const { r, gap, balls } = layout(small);
    expect(balls).toHaveLength(FRAMES);
    for (let v = 0; v <= 100; v += 10) {
      const { from, to } = exposure(balls[1]!, gap, v);
      expect((to - from) / gap).toBeCloseTo(v / 100);
    }
    expect(exposure(balls[1]!, gap, 100).from).toBeCloseTo(balls[0]!);
    expect(exposure(balls[0]!, gap, 100).from - r).toBeGreaterThan(0);
    expect(balls.at(-1)! + r).toBeLessThan(small ? 460 : 640);
  }
});
test('a row of the smear is the average of the ball over its way', () => {
  const r = 20;
  for (const moved of [14, 40, 143]) {
    for (const h of [0, 8, 17]) {
      const { half, ramp, peak } = row(h, r, moved);
      const drawn = (x: number) => peak * Math.max(0, Math.min(1, (x + half) / ramp, (moved + half - x) / ramp));
      const steps = 4000, middle = Math.min(1, (2 * r) / moved);
      for (let x = -half - 3; x < moved + half + 3; x += 3.7) {
        let hits = 0;
        for (let i = 0; i < steps; i++) if (Math.abs(x - (moved * (i + 0.5)) / steps) < half) hits++;
        expect(drawn(x), `${x} in row ${h}, moved ${moved}`).toBeCloseTo(hits / steps / middle, 1);
      }
    }
  }
});
test('the motion blur text gives the distance', () => {
  expect(blurText(50, true)).toBe('Each ball is smeared over 50% of the distance it moves in one frame. Shown 12 times slower than a film.');
  expect(blurText(100, true)).toContain('in one frame, with no gaps');
  expect(blurText(0, true)).toContain('At 0%, there is no smear');
  expect(blurText(50, false)).toMatch(/^Without it/);
});

test('the vignette takes the chosen part of the light in the corner and none in the middle', () => {
  for (let v = 10; v <= 100; v += 10) {
    expect(darkness(v, 0)).toBe(0);
    expect(darkness(v, 1)).toBeCloseTo(v / 100);
    for (let d = 0.45; d <= 1; d += 0.05) {
      expect(darkness(v, d)).toBeGreaterThan(darkness(v, d - 0.05)); // darker toward the corner
      expect(darkness(v, d)).toBeGreaterThan(darkness(v - 10, d)); // darker with each step
    }
  }
});
test('the vignette leaves the coyote as he was, and the middle of a side is brighter than a corner', () => {
  const away = (x: number, y: number) => Math.hypot(2 * x - 1, 2 * y - 1) / Math.SQRT2;
  expect(darkness(50, away(SPOT.x, SPOT.y))).toBeLessThan(0.04);
  expect(darkness(50, away(0, 0.5))).toBeLessThan(darkness(50, away(0, 0)) / 1.5);
});
test('the picture and the curve of the vignette fit at every size', () => {
  for (const [W, H, wide] of [[460, 340, 278], [460, 340, 429], [640, 400, 430], [640, 400, 900]] as const) {
    const { low, picture } = vignetteLayout(W, H, W / wide);
    expect(picture.h).toBeGreaterThan(200);
    expect(low - 44 - (picture.y + picture.h), 'space over the curve').toBeGreaterThan(8);
    expect(H - 10 - 0.75 * 15 * (W / wide) - low, 'space over the words').toBeGreaterThan(6);
  }
});
test('the vignette text says what the corners look like', () => {
  expect(vignetteText(50, true)).toBe('The corners are 50% darker. The middle stays as it was, so the eye goes to the coyote.');
  expect(vignetteText(0, true)).toMatch(/^At 0%, the corners are as bright/);
  expect(vignetteText(100, true)).toContain('100% darker, so what is there is hard to see');
  expect(vignetteText(50, false)).toMatch(/^Without it/);
  for (const tip of [20, 70]) expect(tooDark(tip)).toBe(false); // the values in `adjust`
});

test('each step makes the trail longer by the same part of the swing, up to the whole swing', () => {
  const long = (ms: number) => swept(END, ms).to - swept(END, ms).from;
  expect(long(0)).toBe(0);
  for (let ms = 20; ms <= 300; ms += 20) expect((long(ms) - long(ms - 20)) / long(300)).toBeCloseTo(20 / 300);
  expect(swept(END, 300).from).toBeCloseTo(angle(SWING + PAUSE));
});
test('the first trail is gone before the second swing, and nothing trails a sword that stands still', () => {
  for (const u of [0, SWING + 0.3, SWING + PAUSE]) expect(swept(u, 300).from).toBeCloseTo(swept(u, 300).to);
});
test('the sword and its trail stay inside the figure and over the ground', () => {
  for (const [W, H, wide] of [[460, 340, 278], [460, 340, 429], [640, 400, 430], [640, 400, 900]] as const) {
    const { hand, reach, floor, k } = trailLayout(H, W / wide, W === 460);
    expect(hand - reach).toBeGreaterThan(8);
    expect(W / 2 - reach).toBeGreaterThan(8);
    for (let u = 0; u <= END; u += 0.01) expect(hand + Math.sin(angle(u)) * reach + 8 * k).toBeLessThan(floor);
  }
});
test('the trail text gives the time, and says when it is the whole swing', () => {
  expect(trailText(120, true)).toBe('The streak shows where the blade was in the last 120 ms. Shown 3 times slower.');
  expect(trailText(280, true)).not.toContain('whole swing');
  expect(trailText(300, true)).toContain('in the last 300 ms: the whole swing.');
  expect(trailText(0, true)).toMatch(/^At 0 ms nothing stays behind/);
  expect(trailText(120, false)).toMatch(/^Without it/);
});

test('two coats of fog hide the chosen part of the far hills, and one hides less', () => {
  for (let v = 0; v <= 100; v += 10) {
    expect(1 - (1 - coat(v)) ** 2).toBeCloseTo(v / 100);
    if (v % 100) expect(coat(v)).toBeLessThan(v / 100);
  }
});
test('the fog text says how far the hills are faded', () => {
  expect(fogText(60, true)).toBe('The far hills are 60% faded and the near hills less, so you see which are farther away. The coyote stays clear.');
  expect(fogText(90, true)).toContain('90% faded, so they are almost gone');
  expect(fogText(100, true)).toBe('At 100%, everything behind the coyote is gone.');
  for (const text of [fogText(0, true), fogText(60, false)]) expect(text).toContain('nothing fades');
});

test('the focus makes one thing sharp at a time, and the text names it', () => {
  const sharp = (focus: number) => (['coyote', 'near hills', 'far hills'] as const).filter((place) => blurAt(AWAY[place], focus) === 0);
  for (let focus = 10; focus <= 100; focus += 10) {
    const found = sharp(focus), text = focusText(focus, true);
    expect(found.length, `${focus} m`).toBeLessThan(2);
    expect(text).toContain(found[0] ? `The ${found[0]} ` : 'Nothing is near it, so the whole picture is blurred');
    for (const away of Object.values(AWAY)) if (blurAt(away, focus)) expect(blurAt(away, focus), 'easy to see').toBeGreaterThan(2);
  }
  expect([20, 40, 60, 80, 100].map((focus) => sharp(focus)[0])).toEqual(['coyote', undefined, 'near hills', undefined, 'far hills']);
});
test('blur grows with the distance from the sharp range', () => {
  expect(blurAt(100, 20)).toBeGreaterThan(blurAt(60, 20));
  expect(blurAt(20, 100)).toBeGreaterThan(blurAt(60, 100));
});
test('the picture, the word "sharp" and the marked range fit at every size', () => {
  for (const [W, H, wide] of [[460, 340, 278], [460, 340, 429], [640, 400, 430], [640, 400, 900]] as const) {
    const px = W / wide, { low, picture, X } = focusLayout(W, H, px);
    expect(low - 16 - 0.75 * 15 * px - (picture.y + picture.h), 'space over the word').toBeGreaterThan(6);
    expect(low + 10 + 17 * px, 'the letters below the line').toBeLessThan(H);
    expect(X(range(10).from)).toBeGreaterThanOrEqual(20);
    expect(X(range(100).to)).toBeLessThanOrEqual(W - 20 + 1e-9);
  }
});
test('without depth of field the text says that all is sharp', () => expect(focusText(20, false)).toMatch(/^Without depth of field, everything is sharp/));

test('the specks change 8 times a second, each time to a new place, and the replay ends in the still', () => {
  const seen = Array.from({ length: 200 }, (_, i) => pattern((i / 200) * LENGTH));
  expect(new Set(seen).size).toBe(8 * LENGTH);
  expect(seen.at(-1)).toBe(LAST);
  expect(pattern(LENGTH)).toBe(LAST);
  for (let i = -1; i <= LAST; i++) { // the close-ups show the two patterns before, too
    const a = shift(i), b = shift(i - 1);
    expect(Math.hypot(a.x - b.x, a.y - b.y), `pattern ${i}`).toBeGreaterThan(8);
  }
});
test('the close-ups stay clear of the picture and leave room for their words', () => {
  for (const [W, H, wide] of [[460, 340, 278], [460, 340, 429], [640, 400, 430], [640, 400, 900]] as const) {
    const { shots, picture } = grainLayout(W, H, W === 460), px = W / wide;
    expect(shots[0]!.y - picture.y - picture.h).toBeGreaterThan(8);
    expect(shots[0]!.x - 20, 'the words are about 5.6 times their size').toBeGreaterThan(5.6 * 15 * px);
    const { corner, middle } = splitLayout(W, H, W === 460);
    expect(middle.shot.x - corner.shot.x - corner.shot.w - 12, 'the words are about 3.5 times their size').toBeGreaterThan(3.5 * 15 * px);
    expect(corner.spot.y, 'the marked spot is inside the picture').toBeGreaterThan(picture.y);
  }
});
test('the film grain text says when the specks are too strong', () => {
  expect(grainText(30, true)).toBe('Fine specks at 30% strength lie over the picture. They change all the time. Shown slower than in a film.');
  expect(grainText(70, true)).toContain('At 70%, the specks are so strong that the whole picture looks dirty.');
  for (const text of [grainText(0, true), grainText(30, false)]) expect(text).toContain('perfectly clean');
});

test('red and blue are the chosen distance apart in the corner, and together in the middle', () => {
  const { picture } = splitLayout(640, 400, false), half = Math.hypot(picture.w, picture.h) / 2;
  for (const gap of [0, 6, 20]) expect(half * (1 + growth(gap, picture)) - half).toBeCloseTo(gap);
});
test('the chromatic aberration text gives the distance', () => {
  expect(aberrationText(6, true)).toBe('The colors are 6 px apart in the corners and less toward the middle, so the coyote stays almost clean.');
  expect(aberrationText(20, true)).toContain('20 px apart in the corners. The lines fall apart');
  for (const text of [aberrationText(0, true), aberrationText(6, false)]) expect(text).toContain('every line is black');
});

test('each step of rim light makes the edge wider and brighter, and 0% has none', () => {
  expect(edge(0)).toEqual({ wide: 0, strong: 0 });
  for (let v = 10; v <= 100; v += 10) {
    expect(edge(v).wide).toBeGreaterThan(edge(v - 10).wide);
    expect(edge(v).strong).toBeGreaterThan(edge(v - 10).strong);
  }
  expect(edge(100).strong).toBeLessThanOrEqual(1);
});
test('the rim light text says when the edge is too weak or too strong', () => {
  for (const good of [30, 50, 70]) expect(rimText(good, true)).toContain('stands out from the dark'); // the default and the values in `adjust`
  expect(rimText(10, true)).toContain('still hard to see');
  expect(rimText(100, true)).toContain('so bright');
  for (const text of [rimText(0, true), rimText(50, false)]) expect(text).toContain('melts into the dark background');
});

test('the beams have dark air between them, and stay inside the room', () => {
  for (const [W, H] of [[640, 400], [460, 340]] as const) {
    const { room, floor, beams } = raysLayout(W, H);
    /** Where a side of a beam crosses the height y. */
    const at = ([ax, ay]: [number, number], [bx, by]: [number, number], y: number) => ax + ((bx - ax) * (y - ay)) / (by - ay);
    for (const y of [floor - 40, floor, floor + 30]) {
      for (const i of [1, 2]) {
        const [, topRight, far] = beams[i - 1]!.air, next = beams[i]!.air;
        expect(at(next[4]!, next[5]!, y) - at(topRight!, far!, y), `before beam ${i} at ${y}`).toBeGreaterThan(8);
      }
    }
    for (const { air } of beams) for (const [x, y] of air) {
      expect(x).toBeLessThan(room.x + room.w);
      expect(y).toBeLessThan(room.y + room.h);
    }
  }
});
test('god rays cover more with each step, and most at the window', () => {
  expect(cover(0, 0)).toBe(0);
  for (let v = 10; v <= 100; v += 10) {
    expect(cover(v, 1)).toBeGreaterThan(cover(v - 10, 1));
    expect(cover(v, 1)).toBeLessThan(cover(v, 0));
  }
});
test('the god rays text says when the air is empty and when the beams hide things', () => {
  for (const good of [30, 50, 70]) expect(raysText(good, true)).toContain('dusty air');
  expect(raysText(100, true)).toContain('hard to see what is behind them');
  for (const text of [raysText(0, true), raysText(50, false)]) expect(text).toContain('looks empty');
});

test('the rings lie in a line with the sun and the middle, slide the other way, and stay in the picture', () => {
  for (const [w, h] of [[600, 360], [420, 300]] as const) {
    const at = { x: 20, y: 20, w, h }, mx = 20 + w / 2, my = 20 + h / 2;
    for (let u = 0; u <= SUNSHINE; u += 0.1) {
      const sun = sunAt(u, at);
      for (const { x, y, r } of rings(sun, at)) {
        expect((x - mx) * (sun.y - my) - (y - my) * (sun.x - mx)).toBeCloseTo(0);
        expect(y).toBeGreaterThan(my);
        expect(x - r).toBeGreaterThan(20);
        expect(x + r).toBeLessThan(20 + w);
        expect(y + r).toBeLessThan(20 + h);
      }
    }
    const first = rings(sunAt(0, at), at), last = rings(sunAt(SUNSHINE, at), at);
    expect(sunAt(SUNSHINE, at).x).toBeGreaterThan(sunAt(0, at).x);
    first.forEach(({ x }, i) => expect(last[i]!.x).toBeLessThan(x));
  }
  expect(flareText(0, true)).toContain('the rings slide left');
  expect(flareText(0, false)).toMatch(/^Without it/);
});

test('with parallax, far hills are as much slower as the line says, and at 0% all move together', () => {
  expect(speed(0, 80)).toBe(1);
  expect(speed(0.5, 80)).toBeCloseTo(0.6);
  expect(speed(1, 80)).toBeCloseTo(0.2);
  for (const away of [0, 0.5, 1]) expect(speed(away, 0)).toBe(1);
  expect(speed(1, 100)).toBe(0);
  expect(parallaxText(80, true)).toBe('The far hills move 80% slower than the ground and the near hills 40% slower, so you see which are farther away.');
  expect(parallaxText(100, true)).toContain('do not move at all');
  for (const text of [parallaxText(0, true), parallaxText(80, false)]) expect(text).toContain('as fast as the ground');
});

test('he turns yellow all at once at each hit, is himself again before the next one, and the replay ends at a hit', () => {
  for (let ms = 50; ms <= 600; ms += 50) {
    expect(flash(LAST_HIT, ms)).toBe(1);
    expect(flash(LAST_HIT - 0.001, ms), 'before the last hit').toBe(0);
    expect(flash(LAST_HIT - CYCLE + ms / 2000, ms)).toBeCloseTo(0.5);
    expect(flash(LAST_HIT - CYCLE + ms / 1000, ms)).toBeCloseTo(0);
  }
  for (let u = 0; u <= LAST_HIT; u += 0.01) expect(flash(u, 0)).toBe(0);
  expect(sinceHit(0.1)).toBeNull();
  expect(flight(LAST_HIT), 'the fireball touches him in the still').toBe(1);
});
test('never more than three flashes in one second on the screen', () => {
  const starts: number[] = [];
  for (let u = 0, before = 0; u <= LAST_HIT + 1e-9; u += 0.001) {
    const now = flash(u, 600);
    if (now > before) starts.push(u * SLOW);
    before = now;
  }
  for (const from of starts) expect(starts.filter((at) => at >= from && at < from + 1).length).toBeLessThanOrEqual(3);
  expect(starts.length).toBeGreaterThan(0);
});
test('the hit flash text gives the time, and says when it is too long', () => {
  expect(flashText(250, true)).toBe('The fireball hits, and the whole coyote turns yellow at once. The yellow is gone after 250 ms. Shown 2 times slower.');
  for (const good of [150, 250, 300]) expect(flashText(good, true)).not.toContain('too slow');
  expect(flashText(600, true)).toContain('too slow');
  for (const text of [flashText(0, true), flashText(250, false)]) expect(text).toContain('nothing on the coyote changes');
});

test('the chosen part of the coyote is gone: 0% has no glow, and 100% leaves nothing', () => {
  const dots = Array.from({ length: 4000 }, (_, i) => noise((i % 80) * 0.7, Math.floor(i / 80) * 0.7)), place = [...ranks(dots)];
  for (let v = 0; v <= 100; v += 10) {
    const all = place.map((rank) => dotAt(rank, v / 100));
    expect(all.filter((what) => what === 'gone').length / all.length, `${v}%`).toBeCloseTo(v / 100, 2);
    expect(all.includes('glow'), `glow at ${v}%`).toBe(v > 0 && v < 100);
  }
});
test('a hole only grows', () => {
  for (const rank of [0.05, 0.4, 0.95]) for (let v = 1; v <= 100; v++) if (dotAt(rank, (v - 1) / 100) === 'gone') expect(dotAt(rank, v / 100)).toBe('gone');
});
test('the dissolve text says how much is gone', () => {
  for (const good of [30, 40, 60]) expect(dissolveText(good, true)).toBe(`${good}% of the coyote is gone, in uneven patches. The edges of the holes glow.`);
  expect(dissolveText(80, true)).toContain('hard to see what it was');
  expect(dissolveText(100, true)).toContain('nothing is left');
  expect(dissolveText(40, false)).toMatch(/^Without it/);
});

test('one sword stands among the other things, and its thickest outline stays clear of them and of the border', () => {
  for (const [W, H, small, wide] of [[460, 340, true, 278], [640, 400, false, 430]] as const) {
    const { things, wide: column, scale } = shelves(W, H, small), swords = things.filter((t) => t.kind === 'sword'), thick = (20 * W) / wide;
    expect(swords).toHaveLength(1);
    expect(swords[0]!.x).toBeCloseTo(W / 2 + column);
    expect(9 * scale + thick, 'half the sword, its line, and half a bomb').toBeLessThan(column - 25 * scale);
    expect(swords[0]!.shelf - 54 * scale - thick).toBeGreaterThan(8);
  }
});
test('the outline text gives the width, and says when the line is too thick', () => {
  for (const good of [2, 4, 6]) expect(outlineText(good, true)).toContain(`a line of ${good} px all around it`);
  expect(outlineText(20, true)).toContain('so thick');
  for (const text of [outlineText(0, true), outlineText(4, false)]) expect(text).toContain('gets lost');
});

test('at the end all three lights overlap in the middle, each two of them elsewhere, and none leaves the picture', () => {
  for (const [w, h] of [[600, 360], [420, 300]] as const) {
    const at = { x: 20, y: 20, w, h }, { r, places } = lights(TOGETHER, at);
    const on = (x: number, y: number) => places.filter((p) => Math.hypot(p.x - x, p.y - y) < r).length;
    const mx = places.reduce((sum, p) => sum + p.x, 0) / 3, my = places.reduce((sum, p) => sum + p.y, 0) / 3;
    expect(on(mx, my)).toBe(3);
    for (const p of places) {
      expect(on(mx - (p.x - mx) * 0.9, my - (p.y - my) * 0.9), 'across from a light').toBe(2);
      expect(on(mx + (p.x - mx) * 2, my + (p.y - my) * 2), 'the outer part of a light').toBe(1);
    }
    for (let u = 0; u <= TOGETHER; u += 0.1) for (const p of lights(u, at).places) {
      expect(p.x - r).toBeGreaterThan(20);
      expect(p.x + r).toBeLessThan(20 + w);
      expect(p.y - r).toBeGreaterThan(20);
      expect(p.y + r).toBeLessThan(20 + h);
    }
  }
  expect(blendText(0, false)).toMatch(/^Without it/);
});

test('the soft shadow is darkest where things touch, fades to nothing, and grows with every step', () => {
  for (let v = 10; v <= 100; v += 10) {
    expect(shade(v, 0)).toBeGreaterThan(shade(v - 10, 0));
    for (let away = 1; away <= 15; away++) expect(shade(v, away)).toBeLessThan(shade(v, away - 1));
    expect(shade(v, 15)).toBe(0);
  }
  expect(shade(0, 0)).toBe(0);
});
test('every box is whole in the picture, and every side that touches something has a shadow', () => {
  for (const at of [{ x: 20, y: 20, w: 600, h: 360 }, { x: 20, y: 20, w: 420, h: 300 }]) {
    for (const { x, y, z, w, d, h } of BOXES) for (const dx of [0, w]) for (const dy of [0, d]) for (const dz of [0, h]) {
      const [a, b] = place(at, [x + dx, y + dy, z + dz]);
      expect(a > at.x + 10 && a < at.x + at.w - 10 && b > at.y + 10 && b < at.y + at.h - 10, `${a}, ${b}`).toBe(true);
    }
  }
  const open = SIDES.filter((side) => !side.touch.length);
  expect(open.map((side) => side.from), 'only the top of the box that stands alone').toEqual([[10, 38, 20]]);
});
test('the ambient occlusion text gives the strength, and says when it is too much', () => {
  for (const good of [30, 50, 70]) expect(occlusionText(good, true)).toContain(`at ${good}% strength`);
  expect(occlusionText(80, true)).toContain('dirty');
  for (const text of [occlusionText(0, true), occlusionText(50, false)]) expect(text).toContain('hard to tell');
});

test('hot air bends what is behind it by up to the value, and not at all at its edges', () => {
  const places = Array.from({ length: 41 }, (_, i) => i / 40);
  for (const u of [0, 1, HAZE]) {
    const all = places.flatMap((x) => places.map((y) => Math.hypot(...bend(x, y, u))));
    expect(Math.max(...all)).toBeLessThanOrEqual(1);
    expect(Math.max(...all), `${u} s`).toBeGreaterThan(0.8);
    for (const k of places) for (const [x, y] of [[0, k], [1, k], [k, 0], [k, 1]] as const) expect(Math.hypot(...bend(x, y, u))).toBeCloseTo(0);
  }
});
test('the house is wider than the hot air, so straight and bent parts are both there', () => {
  const { house, air } = hazeLayout({ x: 20, y: 20, w: 420, h: 300 });
  expect(air.x).toBeGreaterThan(house.x + 20);
  expect(air.x + air.w).toBeLessThan(house.x + house.w - 20);
});
test('the heat haze text gives the value, and says when it looks like water', () => {
  for (const good of [4, 6, 10]) expect(hazeText(good, true)).toMatch(new RegExp(`by up to ${good} px. The fire`));
  expect(hazeText(14, true)).toContain('like water');
  for (const text of [hazeText(0, true), hazeText(6, false)]) expect(text).toContain('straight');
});

const square = Array.from({ length: 64 }, (_, i) => [i % 8, Math.floor(i / 8)] as const);
test('the dots of a small square together give the light that the sky should have there', () => {
  expect(new Set(square.map(([x, y]) => limit(x, y))).size).toBe(64);
  for (let down = 0; down <= 1; down += 0.05) {
    const mixed = square.reduce((sum, [x, y]) => sum + LIGHTS[colorAt(sky(down), x, y, true)]!, 0) / 64;
    expect(Math.abs(mixed - sky(down)), `${down}`).toBeLessThan(0.02);
  }
});
test('without dithering the sky is three flat stripes', () => {
  const rows = Array.from({ length: 100 }, (_, i) => new Set(square.map(([x, y]) => colorAt(sky(i / 99), x, y, false))));
  expect(rows.every((colors) => colors.size === 1)).toBe(true);
  const colors = rows.map((row) => [...row][0]!);
  expect(colors).toEqual([...colors].sort());
  expect(new Set(colors).size).toBe(3);
  expect(ditherText(0, false)).toMatch(/^Without it/);
});
test('the close-up stays below the picture and shows its dots bigger', () => {
  for (const [W, H, small, wide] of [[460, 340, true, 278], [640, 400, false, 430], [640, 400, false, 900]] as const) {
    const { close, picture } = ditherLayout(W, H, small);
    expect(close.y).toBeGreaterThan(picture.y + picture.h + 8);
    expect(close.w / CLOSE, 'one dot').toBeGreaterThan(2.5 * 2 * (W / wide));
  }
});

test('with anti-aliasing a square keeps its gray, without it a square is all black or all white', () => {
  for (const gray of [0, 60, 127, 128, 200, 255]) {
    expect(squareShade(gray, true)).toBe(gray);
    expect(squareShade(gray, false)).toBe(gray < 128 ? 0 : 255);
  }
  expect(edgeText(0, true)).toContain('grays between black and white');
  expect(edgeText(0, false)).toMatch(/^Without it/);
});
test('the close-up shows only the slope, which goes in on its left side and out on its right side', () => {
  const [, [x0, y0], [x1, y1]] = HILL, top = (x: number) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  expect(EDGE.x).toBeGreaterThan(x0);
  expect(EDGE.x + EDGE.w).toBeLessThan(x1);
  expect(top(EDGE.x)).toBeGreaterThan(EDGE.y + 2);
  expect(top(EDGE.x + EDGE.w)).toBeLessThan(EDGE.y + EDGE.h - 2);
});
test('the picture and its close-up are whole, apart, and with room for the label, and the close-up is much bigger', () => {
  for (const [W, H, small, wide, screen] of [[460, 340, true, 278, 1], [460, 340, true, 429, 2], [640, 400, false, 430, 1], [640, 400, false, 430, 2], [640, 400, false, 900, 1]] as const) {
    const px = W / wide, { unit, picture, close } = edgeLayout(W, H, small, screen / px);
    expect(picture.x).toBeGreaterThan(8);
    expect(close.x - picture.x - picture.w).toBeGreaterThan(8);
    expect(close.x + close.w).toBeLessThan(W - 8);
    expect(picture.w / COLUMNS).toBeCloseTo(unit);
    expect(picture.y + ROWS * unit).toBeLessThan(H - 4);
    expect(close.y + close.h + 28 * px).toBeLessThan(H);
    expect(close.w / EDGE.w).toBeGreaterThan(3 * unit);
  }
});

test('the side of a brick that faces the light gets brighter than a flat wall, and the other side darker', () => {
  const y = WALL.h / 8, width = WALL.w / 3.5; // the middle of the first row, where the bricks are whole
  for (const brick of [0, 1, 2]) {
    const left = brick * width + 5, right = (brick + 1) * width - 5;
    const more = (x: number, light: number) => extra(direction(x, y)!, x, y, light);
    expect(more(right, 1), `brick ${brick}, light on the right`).toBeGreaterThan(0.05);
    expect(more(left, 1)).toBeLessThan(-0.1);
    if (brick) expect(more(left, 0), `brick ${brick}, light on the left`).toBeGreaterThan(0.1); // the light is straight above the first one
    expect(more(right, 0)).toBeLessThan(-0.1);
    expect(more((left + right) / 2, 0.3), 'the flat middle').toBeCloseTo(0);
  }
  expect(direction(width, y), 'the joint').toBeUndefined();
  for (const x of [5, 15, 50]) expect(Math.hypot(...direction(x, y)!)).toBeCloseTo(1);
});
test('the light reaches both ends and comes back to its place, without a jump', () => {
  for (const value of [0, 30, 100]) {
    const way = Array.from({ length: 401 }, (_, i) => lightAt((i / 400) * LIGHT, value));
    expect(way[0]).toBeCloseTo(value / 100);
    expect(way.at(-1)).toBeCloseTo(value / 100);
    expect(Math.max(...way)).toBeGreaterThan(0.99);
    expect(Math.min(...way)).toBeLessThan(0.01);
    way.slice(1).forEach((x, i) => expect(Math.abs(x - way[i]!)).toBeLessThan(0.02));
    expect(wallText(value, true)).toContain(`at ${value}% of the width`);
  }
  expect(wallText(30, false)).toMatch(/^Without it/);
});
test('the light stays clear of the sides of the figure and of the normal map', () => {
  for (const [W, H, small] of [[460, 340, true], [640, 400, false]] as const) {
    const { wall, map } = wallLayout(W, H, small);
    expect(wall.x + wall.w).toBeLessThan(W - 32); // half of the light, with its rays
    expect(wall.x - map.x - map.w, 'room for the arrow').toBeGreaterThan(26);
    expect(wall.y).toBeGreaterThan(small ? 67 : 82);
    expect(map.y).toBeGreaterThan(wall.y);
  }
});

const rates = Array.from({ length: 15 }, (_, i) => 2 + i * 2);
test('the game shows every frame in order, as many in a second as the value says, and starts again after the last', () => {
  for (const rate of rates) {
    const second = Array.from({ length: rate }, (_, i) => (i + 0.5) / rate);
    expect(second.map((u) => frameAt(u, rate, true)), `${rate}`).toEqual(second.map((_, i) => i % SHEET));
    for (const start of [0, 1, 2]) expect(second.map((u) => pieceAt(start + u, rate))).toEqual(second.map((_, i) => i));
    expect(frameAt(1, rate, false)).toBe(0);
    const late = (RUN * rate) % 1;
    expect(Math.min(late, 1 - late), `the still is not at a change of frame at ${rate}`).toBeGreaterThan(0.03);
  }
});
test('the eight frames are eight different poses', () => {
  const poses = Array.from({ length: SHEET }, (_, i) => [26, 13].map((speed) => Math.sin(poseTime(i) * speed).toFixed(2)).join());
  expect(new Set(poses).size).toBe(SHEET);
});
test('the sprite sheet text gives the value, and says when it is too slow or too fast', () => {
  for (const good of [6, 10, 14]) expect(runText(good, true)).toContain(`${good} in each second`);
  expect(runText(4, true)).toContain('jerky');
  expect(runText(20, true)).toContain('too fast');
  expect(runText(10, false)).toMatch(/^Without it/);
});
test('the sheet, the game and the second stay apart, with room for their labels', () => {
  for (const [W, H, small, wide] of [[460, 340, true, 278], [460, 340, true, 429], [640, 400, false, 430], [640, 400, false, 900]] as const) {
    const { sheet, game, second } = sheetLayout(W, H, small), tall = 15 * (W / wide), gap = tall * 0.7;
    expect(game.x - sheet.x - sheet.w).toBeGreaterThan(38);
    expect(game.y - gap - tall, 'over the game').toBeGreaterThan(0);
    expect(second.y - gap - tall, 'over the second').toBeGreaterThan(game.y + game.h + 6);
    expect(second.y + second.h).toBeLessThan(H - 8);
  }
});
