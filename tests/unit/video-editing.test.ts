import { expect, test } from 'vitest';
import { pictureIn, SHAPES, sides } from '../../src/demos/aspect-ratio';
import * as b from '../../src/demos/b-roll';
import * as chroma from '../../src/demos/chroma-key';
import * as close from '../../src/demos/close-up';
import { gradingText, strength } from '../../src/demos/color-grading';
import * as cross from '../../src/demos/cross-cut';
import * as dissolve from '../../src/demos/cross-dissolve';
import * as dutch from '../../src/demos/dutch-angle';
import * as rack from '../../src/demos/rack-focus';
import * as action from '../../src/demos/cut-on-action';
import { CUT, jCutText, musicLevel, restTime, SECONDS, soundStart, voiceLevel } from '../../src/demos/j-cut';
import { establishingText, shotsOf } from '../../src/demos/establishing-shot';
import * as fps from '../../src/demos/frame-rate';
import * as l from '../../src/demos/l-cut';
import { barIn, lowest } from '../../src/demos/lower-third';
import * as pan from '../../src/demos/pan';
import { CAMERA_OFF, CAMERA_ON, cameraAt, EYE, FRAME, MOVE, thirdsText } from '../../src/demos/rule-of-thirds';
import { ANGLE, seenFrom, shots } from '../../src/demos/lib/video';
import { jumpCutText, kept, lengthAfter, place, removed, sourceTime, speech, WHOLE } from '../../src/demos/jump-cut';
import * as safe from '../../src/demos/safe-area';
import * as smash from '../../src/demos/smash-cut';
import * as ramp from '../../src/demos/speed-ramp';
import * as track from '../../src/demos/tracking-shot';
import { BALL, ballAt, matchCutText, moon, RISE } from '../../src/demos/match-cut';

const LEADS = Array.from({ length: 19 }, (_, i) => 0.2 + i * 0.1); // every step of the control

test('the sound of shot two starts before its picture by the time of the control', () => {
  for (const lead of LEADS) {
    expect(CUT - soundStart(lead, true)).toBeCloseTo(lead);
    expect(soundStart(lead, true), 'some of shot one is heard first').toBeGreaterThan(0.5);
  }
  expect(soundStart(0.8, false)).toBe(CUT);
});
test('the tune is heard until the voice begins, at every value and in the steps of the player', () => {
  for (const [lead, on] of [...LEADS.map((v) => [v, true] as const), [0.8, false] as const]) {
    const start = soundStart(lead, on);
    // Added up like in audio.ts, so that a step can land a hair before the start.
    for (let s = 0, i = 0; s <= SECONDS; s += 1 / 40, i++) {
      const at = `second ${i / 40}, ${on ? lead : 'off'}`, music = musicLevel(s, lead, on), voice = voiceLevel(s, lead, on);
      const begun = i / 40 >= start - 1e-6;
      expect(voice > 0, `voice at ${at}`).toBe(begun);
      if (begun) expect(music, `tune at ${at}`).toBeCloseTo(0);
      else if (start - i / 40 > 0.05) expect(music, `tune at ${at}`).toBe(1);
      else expect(music, `tune at ${at}`).toBeGreaterThan(0); // it fades out just before the voice
    }
  }
});
test('the J-cut still sees shot one and hears shot two', () => {
  for (const lead of LEADS) {
    expect(shots(restTime(lead), CUT, soundStart(lead, true))).toEqual({ seen: 1, heard: 2 });
    expect(shots(restTime(lead), CUT, soundStart(lead, false))).toEqual({ seen: 1, heard: 1 });
  }
  expect(shots(CUT, CUT, soundStart(0.8, false))).toEqual({ seen: 2, heard: 2 });
});
test('the J-cut text says how long shot two is heard early', () => {
  expect(jCutText(0.8, true)).toBe('You hear shot 2 for 0.8 s while you still see shot 1.');
  expect(jCutText(2, true)).toContain('for 2 s while');
});

test('the L-cut still sees shot two and hears shot one, and without it the sound changes too', () => {
  for (const extra of LEADS) {
    expect(shots(l.restTime(extra), l.CUT, l.soundEnd(extra, true)), `${extra} s`).toEqual({ seen: 2, heard: 1 });
    expect(shots(l.restTime(extra), l.CUT, l.soundEnd(extra, false)), `${extra} s, off`).toEqual({ seen: 2, heard: 2 });
    expect(l.SECONDS - l.soundEnd(extra, true), 'some of shot two is heard').toBeGreaterThan(0.5);
  }
});
test('the voice of the L-cut goes on after the cut, and the tune starts when it ends', () => {
  for (const [extra, on] of [...LEADS.map((v) => [v, true] as const), [0.8, false] as const]) {
    const end = on ? l.CUT + extra : l.CUT;
    for (let s = 0; s <= l.SECONDS; s += 0.01) {
      if (s < end - 0.05) expect(l.voiceLevel(s, extra, on), `voice at ${s}`).toBeGreaterThan(0);
      if (s < end) expect(l.musicLevel(s, extra, on), `tune at ${s}`).toBe(0);
      if (s > end) expect(l.voiceLevel(s, extra, on), `voice at ${s}`).toBe(0);
      if (s > end + 0.05) expect(l.musicLevel(s, extra, on), `tune at ${s}`).toBe(1);
    }
  }
});
test('the L-cut text says how long shot one is heard after the cut', () => {
  expect(l.lCutText(0.8, true)).toBe('You still hear shot 1 for 0.8 s after the picture changes to shot 2.');
});

/** Where a point of the scene lands in the frame, from 0 to 1. */
const seenAt = (point: { x: number; y: number }, camera: { x: number; y: number; wide: number }) =>
  ({ x: 0.5 + (point.x - camera.x) / camera.wide, y: 0.5 + ((point.y - camera.y) / camera.wide) * FRAME });

test('with the rule of thirds the eye is where two lines cross and the ground is on the lower line', () => {
  const eye = seenAt(EYE, CAMERA_ON);
  expect(eye.x).toBeCloseTo(1 / 3);
  expect(eye.y).toBeCloseTo(1 / 3);
  expect(seenAt({ x: 0, y: 0 }, CAMERA_ON).y).toBeCloseTo(2 / 3);
});
test('without it he is in the middle, and no line touches his face or the ground', () => {
  expect(seenAt({ x: 0, y: -23 }, CAMERA_OFF)).toEqual({ x: 0.5, y: 0.5 });
  for (const n of [seenAt(EYE, CAMERA_OFF).x, seenAt(EYE, CAMERA_OFF).y, seenAt({ x: 0, y: 0 }, CAMERA_OFF).y]) {
    for (const third of [1 / 3, 2 / 3]) expect(Math.abs(n - third)).toBeGreaterThan(0.02);
  }
});
test('the camera moves from the other picture to the one of the switch, and stops there', () => {
  expect(cameraAt(0, true)).toEqual(CAMERA_OFF);
  expect(cameraAt(MOVE, true)).toEqual(CAMERA_ON);
  expect(cameraAt(MOVE, false)).toEqual(CAMERA_OFF);
});
test('the text of the rule of thirds says where he is', () => {
  expect(thirdsText(true)).toContain('two lines cross');
  expect(thirdsText(false)).toContain('middle');
});

const LONGEST = [0.2, 0.4, 0.6000000000000001, 0.8, 1]; // every step of the control

test('each step of the jump cut removes one pause less', () => {
  expect(LONGEST.map((v) => removed(v, true).length)).toEqual([5, 4, 3, 2, 1]);
  expect(removed(0.2, false)).toEqual([]);
});
test('only pauses longer than the control go, and they go whole', () => {
  for (const v of LONGEST) for (const { from, to } of removed(v, true)) {
    expect(to - from).toBeGreaterThan(v);
    for (let s = from + 0.01; s < to; s += 0.01) expect(speech(s), 'never cuts a word').toBe(0);
  }
});
test('the talk gets shorter by the pauses that went', () => {
  expect(LONGEST.map((v) => lengthAfter(v, true))).toEqual([3.5, 3.8, 4.3, 5, 5.9]);
  expect(lengthAfter(0.4, false)).toBe(WHOLE);
  expect(WHOLE).toBe(7.1);
});
test('the picture skips a pause that went, and shows the whole talk without cuts', () => {
  const [first] = removed(0.4, true);
  expect(sourceTime(first!.from - 0.001, 0.4, true)).toBeCloseTo(first!.from, 2);
  expect(sourceTime(first!.from + 0.001, 0.4, true)).toBeCloseTo(first!.to, 2);
  for (let u = 0; u < WHOLE; u += 0.01) expect(sourceTime(u, 0.4, false)).toBeCloseTo(u);
  for (const { from, to } of kept(0.4, true)) expect(to).toBeGreaterThan(from);
});
test('he moves far at every cut and only a little in the pauses that stay', () => {
  for (const [v, on] of [...LONGEST.map((v) => [v, true] as const), [0.4, false] as const]) {
    const side = (s: number) => place(s, v, on).side;
    for (const { from, to } of removed(v, on)) expect(Math.abs(side(to) - side(from)), `cut at ${from}, ${v} s`).toBeGreaterThan(0.75);
    const stay = removed(0, true).filter((pause) => !removed(v, on).includes(pause));
    for (const { from, to } of stay) expect(Math.abs(side(to) - side(from)), `pause at ${from}, ${v} s`).toBeLessThan(0.1);
    for (let s = 0; s < WHOLE - 0.01; s += 0.01) if (speech(s) && speech(s + 0.01)) expect(side(s + 0.01), `words at ${s}, ${v} s`).toBeCloseTo(side(s));
  }
});
test('the jump cut text counts the pauses and gives both lengths', () => {
  expect(jumpCutText(0.4, true)).toBe('4 pauses longer than 0.4 s are removed. The talk takes 3.8 s, not 7.1 s.');
  expect(jumpCutText(1, true)).toBe('1 pause longer than 1 s is removed. The talk takes 5.9 s, not 7.1 s.');
  expect(jumpCutText(0.4, false)).toBe('Without jump cuts, every pause stays and the talk takes 7.1 s.');
});

test('the ball is where the moon will be when the cut comes', () => {
  expect(ballAt(RISE)).toEqual(moon(true));
  expect(ballAt(0).y, 'it rises').toBeGreaterThan(ballAt(RISE).y);
  for (let u = 0; u < RISE; u += 0.05) expect(ballAt(u + 0.05).y).toBeLessThan(ballAt(u).y);
});
test('without the match cut the moon is smaller and somewhere else', () => {
  const far = moon(false);
  expect(far.r).toBeLessThan(BALL.r / 2);
  expect(Math.hypot(far.x - BALL.x, far.y - BALL.y)).toBeGreaterThan(BALL.r + far.r);
});
test('the match cut text says where the moon is', () => {
  expect(matchCutText(true)).toBe('The moon starts exactly where the ball was, at the same size, so the eye stays in one place.');
  expect(matchCutText(false)).toBe('Without it, the moon is small and in another place, so the eye has to look for it.');
});

test('the B-roll starts before the cut and ends after it, and then he is back', () => {
  expect(b.seen(b.CUT - 0.5, true)).toBe('B-roll');
  expect(b.seen(b.CUT + 0.5, true)).toBe('B-roll');
  expect(b.seen(b.REST, true)).toBe('B-roll');
  for (const s of [0, b.SECONDS - 0.5]) expect(b.seen(s, true)).toBe('coyote');
  for (let s = 0; s < b.SECONDS; s += 0.1) expect(b.seen(s, false)).toBe('coyote');
});
test('he is in another place after the cut, so that it shows without the B-roll', () => {
  expect(b.place(b.CUT).side - b.place(b.CUT - 0.01).side).toBeGreaterThan(1);
  expect(b.place(b.REST)).toEqual(b.place(b.CUT));
});
test('only his voice plays under the B-roll, without a gap', () => {
  expect(Object.keys(b.bRollSound)).toEqual(['voice']);
  for (let s = 0; s <= b.SECONDS; s += 1 / 40) expect(b.bRollSound.voice!(s), `second ${s}`).toBeGreaterThan(0.15);
});

test('the cross-cut takes turns, and without it each scene is shown in one go', () => {
  expect(cross.order(true).map((p) => p.scene)).toEqual([1, 2, 1, 2]);
  expect(cross.order(false).map((p) => p.scene)).toEqual([1, 1, 2, 2]);
  const same = (on: boolean) => cross.order(on).map((p) => `${p.scene} ${p.from}`).sort();
  expect(same(true)).toEqual(same(false));
});
test('in the cross-cut the story goes on from each piece to the next, and never goes back', () => {
  const pieces = cross.order(true);
  pieces.forEach((piece, i) => {
    expect(cross.storyAt(i * cross.PIECE, i, piece)).toBeCloseTo(i / 4);
    expect(cross.storyAt((i + 1) * cross.PIECE, i, piece)).toBeCloseTo((i + 1) / 4);
    expect(cross.storyAt(99, i, piece), 'it stays at its last picture').toBeCloseTo((i + 1) / 4);
  });
  expect(cross.fuseLeft(1)).toBeGreaterThan(0.1);
  expect(cross.fuseLeft(1)).toBeLessThan(cross.fuseLeft(0.5) / 2);
});

/** Every moment the player sets a level, added up like in audio.ts, so that a step can land a hair before the cut. */
const steps = Array.from({ length: Math.round(smash.SECONDS * 40) }).reduce<number[]>((all) => [...all, all.at(-1)! + 1 / 40], [0]);

test('the smash cut is quiet right up to the cut and loud from the cut on', () => {
  const { music, noise } = smash.smashSound(true);
  steps.forEach((s, i) => {
    const after = i / 40 >= smash.CUT;
    expect(noise(s) > 0.5, `noise at ${i / 40}`).toBe(after);
    expect(music(s) > 0, `tune at ${i / 40}`).toBe(!after);
    if (after) expect(smash.loudness(s, true)).toBeGreaterThan(0.7);
    else expect(smash.loudness(s, true)).toBeLessThan(0.2);
  });
});
test('without the smash cut the sound never makes a big step, and ends as loud', () => {
  for (const s of steps.slice(1)) expect(Math.abs(smash.loudness(s, false) - smash.loudness(s - 1 / 40, false)), `at ${s}`).toBeLessThan(0.08);
  expect(smash.loudness(0, false)).toBe(smash.loudness(0, true));
  expect(smash.loudness(smash.SECONDS, false)).toBeCloseTo(smash.loudness(smash.SECONDS, true));
});

test('the cut on action comes while he rises, and without it he stands still before and after', () => {
  const cut = action.cutAt(true);
  expect(action.done(cut)).toBeGreaterThan(0.25);
  expect(action.done(cut)).toBeLessThan(0.5);
  for (const s of [cut - 0.02, cut, cut + 0.02]) expect(action.pose(s), `${s}`).toMatchObject({ on: false, vy: -1 });
  const late = action.cutAt(false);
  expect(action.pose(late - 0.2)).toEqual(action.pose(action.SECONDS));
});

test('only the establishing shot shows the place from outside, and it comes first', () => {
  expect(shotsOf(true).map((shot) => shot.inside)).toEqual([false, true]);
  expect(shotsOf(false).map((shot) => shot.inside)).toEqual([true, true]);
  expect(shotsOf(true)[0].camera.wide, 'it is the widest').toBeGreaterThan(shotsOf(true)[1].camera.wide);
  expect(shotsOf(false)[0].camera, 'the same room').toEqual(shotsOf(true)[1].camera);
  expect(establishingText(false)).toContain('starts in a room');
});

const FACES = [30, 40, 50, 60, 70, 80, 90, 100]; // every step of the control

test('the face takes up the part of the height that the control says', () => {
  for (const size of [close.FAR, ...FACES]) {
    const camera = close.cameraFor(size), y = (height: number) => seenAt({ x: 0, y: height }, camera).y;
    expect(y(close.HEAD.chin) - y(close.HEAD.top), `${size}%`).toBeCloseTo(size / 100);
    expect(y(close.HEAD.top), `${size}%, nothing is cut off`).toBeGreaterThan(-1e-6);
  }
});
test('the close-up text says he is seen whole only when his feet are in the picture', () => {
  for (const size of FACES) expect(close.closeUpText(size, true).includes('the whole coyote'), `${size}%`).toBe(close.lowest(size) > 0);
  expect(close.closeUpText(80, true)).toBe('The face is 80% as high as the picture. You see the face and the tear, and almost nothing else.');
  expect(close.closeUpText(80, false)).toContain('only 15%');
});
test('the close-up starts from the far picture and ends at the size of the control', () => {
  expect(close.sizeAt(0, 80, true)).toBe(close.FAR);
  expect(close.sizeAt(close.MOVE, 80, true)).toBe(80);
  expect(close.sizeAt(close.MOVE, 80, false)).toBe(close.FAR);
});

const outside = (across: number) => Math.abs(across) > 1.3; // more than the edge: no part of it is seen

test('the angle of the picture is the same as on the plan', () => {
  const edge = Math.tan((ANGLE / 2) * (Math.PI / 180)) * 100;
  expect(seenFrom({ x: 0, turn: 0 }, { x: edge, deep: 100 }).across).toBeCloseTo(1);
  expect(seenFrom({ x: 0, turn: ANGLE / 2 }, { x: edge, deep: 100 }).across).toBeCloseTo(0);
});
test('the pan turns from him to the house and never leaves its place', () => {
  for (let u = 0; u <= pan.TURN; u += 0.1) expect(pan.aimAt(u, true).x).toBe(0);
  expect(seenFrom(pan.aimAt(0, true), pan.HIM).across).toBeCloseTo(0);
  expect(outside(seenFrom(pan.aimAt(0, true), pan.HOUSE).across)).toBe(true);
  expect(seenFrom(pan.aimAt(pan.TURN, true), pan.HOUSE).across).toBeCloseTo(0);
  expect(outside(seenFrom(pan.aimAt(pan.TURN, true), pan.HIM).across)).toBe(true);
  expect(outside(seenFrom(pan.aimAt(pan.TURN, false), pan.HOUSE).across), 'without it').toBe(true);
});
test('the tracking shot travels without turning, with him in the middle', () => {
  for (let u = 0; u <= track.SECONDS; u += 0.1) {
    expect(track.aimAt(u, true).turn).toBe(0);
    expect(seenFrom(track.aimAt(u, true), track.him(u)).across).toBeCloseTo(0);
  }
  expect(track.aimAt(track.SECONDS, true).x).toBeGreaterThan(track.aimAt(0, true).x);
  expect(seenFrom(track.aimAt(0, false), track.him(0)).across, 'without it he starts in the middle').toBeCloseTo(0);
  expect(outside(seenFrom(track.aimAt(track.SECONDS, false), track.him(track.SECONDS)).across), 'and is gone at the end').toBe(true);
});

const RATES = Array.from({ length: 10 }, (_, i) => 6 + i * 6); // every step of the control

test('each frame rate shows all its pictures in the same second, on slow and fast screens', () => {
  for (const hz of [30, 60, 90, 144]) for (const n of [fps.FEW, ...RATES]) {
    const drawn = Array.from({ length: hz * fps.SLOW }, (_, i) => fps.pictureAt(i / hz / fps.SLOW, n));
    expect(new Set(drawn).size, `${n} pictures at ${hz} Hz`).toBe(n);
  }
  for (const n of RATES) expect(fps.pictureAt(1, n), 'the still is the last picture').toBe(n - 1);
});
test('the ball never jumps in height by itself, and stays in the figure', () => {
  for (let s = 0; s < 1; s += 0.001) {
    expect(Math.abs(fps.height(s + 0.001) - fps.height(s)), `${s}`).toBeLessThan(0.01);
    expect(fps.height(s)).toBeGreaterThanOrEqual(-1e-9);
    expect(fps.height(s)).toBeLessThanOrEqual(1);
  }
});
test('the frame rate text counts the pictures and calls only small numbers choppy', () => {
  for (const n of RATES) {
    expect(fps.frameRateText(n, true)).toContain(`${n} pictures each second`);
    expect(fps.frameRateText(n, true).includes('skips'), `${n}`).toBe(n < 24);
  }
  expect(fps.frameRateText(30, false)).toContain('only 4 pictures');
});

const SLOWEST = [10, 20, 30, 40, 50, 60, 70, 80, 90]; // every step of the control

test('the speed ramp starts and ends at normal speed, reaches the slowest one, and has no step', () => {
  for (const v of SLOWEST) {
    const speeds = Array.from({ length: 1001 }, (_, i) => ramp.speedAt(i / 1000, v, true));
    expect([speeds[0], speeds.at(-1)]).toEqual([1, 1]);
    expect(Math.min(...speeds)).toBeCloseTo(v / 100);
    for (let i = 1; i < speeds.length; i++) expect(Math.abs(speeds[i]! - speeds[i - 1]!), `${v}% at ${i}`).toBeLessThan(0.01);
  }
});
test('he moves at the speed that the line shows, and the jump always ends', () => {
  for (const [v, on] of [...SLOWEST.map((v) => [v, true] as const), [30, false] as const]) {
    const whole = ramp.lengthOf(v, on);
    expect(ramp.partAt(whole, v, on), `${v}%`).toBeCloseTo(1);
    for (let u = 0.05; u < whole - 0.05; u += 0.1) {
      const moved = ((ramp.partAt(u + 0.001, v, on) - ramp.partAt(u - 0.001, v, on)) / 0.002) * ramp.JUMP;
      expect(moved, `${v}% at ${u} s`).toBeCloseTo(ramp.speedAt(ramp.partAt(u, v, on), v, on), 1);
    }
  }
  expect(ramp.lengthOf(30, false)).toBeCloseTo(ramp.JUMP);
});

test('color grading gets as strong as the control says, and off it does nothing', () => {
  for (const v of [0, 50, 100]) {
    expect(strength(0, v, true)).toBe(0);
    expect(strength(9, v, true)).toBeCloseTo(v / 100);
    expect(strength(9, v, false)).toBe(0);
    for (const on of [true, false]) expect(gradingText(v, on)).toContain('Real color grading can use every color.');
  }
  expect(gradingText(0, true)).toContain('nothing changes');
});

test('the bar of the lower third stays inside the lowest third', () => {
  for (const picture of [{ x: 12, y: 57, w: 338, h: 225 }, { x: 20, y: 18, w: 540, h: 360 }]) {
    const third = lowest(picture), bar = barIn(picture, 200, 66);
    expect(bar.y).toBeGreaterThan(third.y);
    expect(bar.y + bar.h).toBeLessThan(third.y + third.h);
  }
});

test('each aspect ratio has the shape of its two numbers, and he is whole in it', () => {
  expect(SHAPES.map((shape) => { const { w, h } = sides(shape, 160); return w / h; })).toEqual([16 / 9, 1, 9 / 16]);
  for (const shape of SHAPES) for (const k of [0, 1]) {
    const screen = { x: 0, y: 0, ...sides(shape, 160) }, { at, camera } = pictureIn(screen, shape.camera, k), high = (camera.wide * at.h) / at.w;
    expect(at.w / at.h, `${shape.name} ${k}`).toBeCloseTo(k ? shape.across / shape.up : 16 / 9);
    expect(camera.x - camera.wide / 2, 'his tail').toBeLessThan(-25);
    expect(camera.x + camera.wide / 2, 'his nose').toBeGreaterThan(25);
    expect(camera.y - high / 2, 'his ears').toBeLessThan(-46);
    expect(camera.y + high / 2, 'the ground').toBeGreaterThan(0);
  }
});
test('the wide picture leaves most of the phone empty', () => {
  const phone = sides(SHAPES[2]!, 160), { at } = pictureIn({ x: 0, y: 0, ...phone }, SHAPES[2]!.camera, 0);
  expect(at.h / phone.h).toBeLessThan(0.5);
});

const DISSOLVES = [0.5, 1, 1.5, 2, 2.5, 3]; // every step of the control

test('the cross dissolve mixes both shots for the time of the control, and shows one alone before and after', () => {
  for (const v of DISSOLVES) {
    const { from, to } = dissolve.both(v, true);
    expect(to - from).toBeCloseTo(v);
    expect(from, 'shot 1 alone first').toBeGreaterThan(0);
    expect(dissolve.share(from, v, true)).toBe(0);
    expect(dissolve.share(dissolve.CUT, v, true)).toBeCloseTo(0.5);
    expect(dissolve.share(to, v, true)).toBe(1);
  }
});
test('without the cross dissolve no moment shows both shots', () => {
  for (let s = 0; s <= dissolve.SECONDS; s += 0.01) expect([0, 1]).toContain(dissolve.share(s, 1.5, false));
});
test('the small pictures go from shot one to shot two, and the play ends on the still', () => {
  for (const v of DISSOLVES) {
    const shares = dissolve.MOMENTS.map((s) => dissolve.share(s, v, true));
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
  }
  expect(dissolve.momentAt(1)).toBe(1);
  expect(dissolve.momentAt(99)).toBe(dissolve.CUT);
});

test('the camera of the Dutch angle goes from level to the lean of the control, and back to level without it', () => {
  for (let v = 5; v <= 45; v += 5) {
    expect(dutch.leanAt(0, v, true)).toBe(0);
    expect(dutch.leanAt(99, v, true)).toBe(v);
    expect(dutch.leanAt(0, v, false)).toBe(v);
    expect(dutch.leanAt(99, v, false)).toBe(0);
  }
});
test('he stays inside the picture at every lean', () => {
  const { x, y, wide } = dutch.SCENE, high = wide / dutch.FRAME;
  for (let v = 0; v <= 45; v += 5) for (const [px, py] of [[-25, -27], [0, -46], [25, -28], [7, 0], [-7, 0]] as const) {
    const a = (-v * Math.PI) / 180, dx = px - x, dy = py - y;
    expect(Math.abs(dx * Math.cos(a) - dy * Math.sin(a)), `${px}, ${py} at ${v}`).toBeLessThan(wide / 2);
    expect(Math.abs(dx * Math.sin(a) + dy * Math.cos(a)), `${px}, ${py} at ${v}`).toBeLessThan(high / 2);
  }
});

test('the rack focus starts on the flower, ends on the coyote, and only one of them is sharp', () => {
  expect(rack.blurs(rack.focusAt(0, true))).toEqual({ flower: 0, coyote: 1 });
  expect(rack.blurs(rack.focusAt(99, true))).toEqual({ flower: 1, coyote: 0 });
  for (let u = 0; u < 3; u += 0.05) expect(rack.blurs(rack.focusAt(u, false)), `off, ${u} s`).toEqual({ flower: 0, coyote: 1 });
});
test('he jumps only when the focus has reached him, and stands again at the end', () => {
  for (let u = 0; u < 4; u += 0.02) if (rack.jumpAt(u) > 0) expect(rack.focusAt(u, true)).toBe(1);
  expect(rack.jumpAt(2.3)).toBeGreaterThan(0.9);
  expect(rack.jumpAt(99)).toBe(0);
});

const inside = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
const PHONE = { x: 30, y: 10, w: 180, h: 320 };

test('the app covers no part of the safe area', () => {
  const area = safe.safeArea(PHONE), { bar, text, buttons } = safe.appParts(PHONE);
  for (const part of [bar, text, ...buttons]) {
    const apart = part.y + part.h <= area.y || part.y >= area.y + area.h;
    expect(apart, JSON.stringify(part)).toBe(true);
  }
});
test('the coyote and the title are in the safe area, and without it the app covers them', () => {
  const area = safe.safeArea(PHONE), { bar, text } = safe.appParts(PHONE);
  const on = safe.places(PHONE, true), off = safe.places(PHONE, false);
  for (const [dx, dy] of [[-25, -46], [25, 0]] as const) expect(inside({ x: on.hero.x + dx * on.k, y: on.hero.y + dy * on.k }, area)).toBe(true);
  expect(inside(on.title, area)).toBe(true);
  expect(on.title.y, 'the title is above his ears').toBeLessThan(on.hero.y - 46 * on.k);
  expect(inside(off.title, bar)).toBe(true);
  expect(inside(off.face, text)).toBe(true);
});

test('the wall is in the result at the start and gone at the end, and without the key it stays', () => {
  expect([0, 9].map((u) => chroma.wallLeft(u, true))).toEqual([1, 0]);
  expect([0, 9].map((u) => chroma.wallLeft(u, false))).toEqual([1, 1]);
});
test('the three pictures and their labels fit in the figure at every size of the text', () => {
  for (const [W, H, text, small] of [[460, 340, 14 * 1.65, true], [460, 340, 14 * 1.1, true], [640, 400, 15 * 1.49, false], [640, 400, 15 * 0.9, false]] as const) {
    const { filmed, background, result } = chroma.pictures(W, H, text, small);
    expect(background.y).toBeGreaterThan(filmed.y + filmed.h + 4 + text);
    for (const p of [background, result]) expect(p.y + p.h + 4 + text * 1.25).toBeLessThan(H);
    expect(result.x + result.w).toBeLessThan(W);
    expect(result.w, 'the result is the biggest').toBeGreaterThan(filmed.w * 1.2);
  }
});
