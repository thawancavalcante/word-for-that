import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { LABEL_END, pressText, replayText, STILL, TAGS, underFeet } from '../../src/demos/coyote-time';
import { PAUSES, searches, searchText } from '../../src/demos/debounce';
import { ducked, musicGain, voiceLevel } from '../../src/demos/ducking';
import { restTime, runPhase, sceneTime } from '../../src/demos/hit-stop';
import { LEVELS, scripted } from '../../src/demos/lib/coyote-sim';
import { FADE, offset, shakeText } from '../../src/demos/screen-shake';
import { inset, pose, squashText } from '../../src/demos/squash-and-stretch';
import { terms } from './content';

/** A value written straight before a unit in a template, as in `${ms} ms`. Not `${h}px`: that is CSS. */
const RAW_VALUE = /\$\{(?:[^{}]|\{[^{}]*\})*\}(?:(?:[ \u00a0]|\\u00a0)(?:s|px|dB)\b|(?:[ \u00a0]|\\u00a0)?ms\b|%)/g;
test('a figure whose control can reach 1,000 writes its values with pageValue, so they have a comma', () => {
  const found = (code: string) => code.match(RAW_VALUE) ?? [];
  for (const raw of ['${ms} ms', '${x} px', '${v}%', '${n}\\u00a0s', '${Math.round(ms)} ms', '${ms}ms']) expect(found(`label(\`${raw}\`)`), raw).toEqual([raw]);
  for (const fine of ["${pageValue(ms, { unit: 'ms' })} after", '${15 * px}px Franklin', '${n} searches', '${n} sparks']) expect(found(fine), fine).toEqual([]);

  const big = terms.filter((t) => t.data.demo && t.data.control && t.data.control.max >= 1000).map((t) => `src/demos/${t.data.demo}.ts`);
  expect(big).not.toEqual([]);
  const files = [...new Set(big), ...globSync('src/demos/lib/*.ts')]; // any figure can use a part of lib
  expect(files.flatMap((file) => found(readFileSync(file, 'utf8')).map((raw) => `${file}: ${raw} needs pageValue`))).toEqual([]);
});

/** Buttons that do something a replay does not. All others have one of the two usual texts. */
const OWN_BUTTON: Record<string, string> = {
  'coyote-time': 'Replay the late jump', // the reader can play too, and this button never repeats the reader's own jump
  'procedural-generation': 'Build again', // each press builds two new levels
  'screen-shake': 'Set off the bomb', // nothing plays before the reader presses it
};
test('the button under a figure says "Replay", or "Play with sound" when it plays sound', () => {
  const files = globSync('src/demos/*.ts').map((file) => ({ name: file.replace(/^.*[\\/]|\.ts$/g, ''), code: readFileSync(file, 'utf8') }));
  const wrong = files.flatMap(({ name, code }) => {
    const text = code.match(/^ {2}replay: (.*),/m)?.[1], right = `'${OWN_BUTTON[name] ?? (code.includes('soundPlayer()') ? 'Play with sound' : 'Replay')}'`;
    return text === undefined || text === right ? [] : [`${name}: ${text}, not ${right}`];
  });
  expect(wrong).toEqual([]);
  for (const name of Object.keys(OWN_BUTTON)) expect(files.some((file) => file.name === name), name).toBe(true);
});

/** Texts of a figure, without its comments. */
const words = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, '').match(/'[^'\n]*'|`[^`]*`/g) ?? [];
test('a minus before a number is a real minus sign, not a hyphen', () => {
  const found = (text: string) => /(?:^['`]|\s)-\d/.test(text);
  for (const wrong of ["'-1'", "'like -35 dB'"]) expect(found(wrong), wrong).toBe(true);
  for (const fine of ["'−1'", "'J-cut'", "'1-2'"]) expect(found(fine), fine).toBe(false);
  const svg = (text: string) => /^['`][Mm](?:\d|\$)/.test(text); // the path of a drawing
  const texts = globSync('src/demos/*.ts').flatMap((file) => words(readFileSync(file, 'utf8')).filter((text) => !svg(text)).map((text) => ({ file, text })));
  for (const { id, data } of terms) for (const text of [data.definition, data.prompt, ...(data.adjust ?? []), ...data.watch.flatMap((w) => [w.title, w.text])]) texts.push({ file: id, text });
  expect(texts.filter(({ text }) => found(text))).toEqual([]);
});

test('the coyote is "it" in the texts of the figures, not "he"', () => {
  const people = ['row-level-security', 'state-machine', 'vision-cone']; // Ben, and the guards
  const found = globSync('src/demos/*.ts').filter((file) => !people.some((name) => file.includes(name)))
    .flatMap((file) => words(readFileSync(file, 'utf8')).filter((text) => /\b(?:he|him|his|himself)\b/i.test(text)).map((text) => `${file}: ${text}`));
  expect(found).toEqual([]);
});

test('the texts of the figures say "gray", not "grey"', () => {
  const found = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, '').match(/['"`][^'"`\n]*\b[Gg]rey\b/g) ?? []; // comments and the constant GREY are free
  expect(found("say('A grey box.'); // a grey box")).toHaveLength(1);
  expect(globSync('src/demos/**/*.ts').flatMap((file) => found(readFileSync(file, 'utf8')).map((text) => `${file}: ${text}`))).toEqual([]);
});

test('debounce searches once after the last key', () => expect(searches(300, true)).toEqual([1.1]));
test('a wait shorter than the gaps searches more', () => expect(searches(100, true).length).toBeGreaterThan(1));
test('off searches once per key', () => expect(searches(300, false)).toHaveLength(6));
test('the debounce text counts the pauses that are longer than the wait, at every value', () => {
  expect(PAUSES).toEqual([160, 140, 220, 140, 140]);
  const { min, max, step } = terms.find((t) => t.id === 'programming/debounce')!.data.control!;
  for (let ms = min; ms <= max; ms += step) {
    const longer = PAUSES.filter((pause) => pause > ms).length, text = searchText(ms, true);
    expect(searches(ms, true), `${ms} ms`).toHaveLength(longer + 1); // one after each longer pause starts, one after the last key
    if (!longer) expect(text).toContain(`One search, sent ${ms} ms after typing stops.`);
    else {
      const which = { 1: 'one pause is', 5: 'every pause is' }[longer] ?? `${longer} pauses are`;
      expect(text).toContain(`${longer + 1} searches instead of one: ${which} longer than ${ms} ms.`);
    }
  }
});
test('the debounce text says what each search follows', () => {
  expect(searchText(100, true)).toBe('6 searches instead of one: every pause is longer than 100 ms. Shown 1.6 times slower.');
  expect(searchText(150, true)).toBe('3 searches instead of one: 2 pauses are longer than 150 ms. Shown 1.6 times slower.');
  expect(searchText(300, true)).toBe('One search, sent 300 ms after typing stops. Shown 1.6 times slower.');
  expect(searchText(300, false)).toBe('Without it, every key runs a search: 6 in total. Shown 1.6 times slower.');
});

test('hit stop holds the scene at the hit for the chosen time', () => {
  expect(sceneTime(0.2, 80)).toEqual({ s: 0.2, frozen: false });
  expect(sceneTime(0.34, 80)).toEqual({ s: 0.3, frozen: true });
  const after = sceneTime(0.5, 80);
  expect(after.frozen).toBe(false);
  expect(after.s).toBeCloseTo(0.42);
});
test('hit stop at 0 ms never freezes', () => {
  for (let u = 0; u < 1; u += 0.01) expect(sceneTime(u, 0).frozen).toBe(false);
});
test('the hit stop still shows the freeze, or the block flying when nothing freezes', () => {
  expect(restTime(80, true)).toBeCloseTo(0.34);
  expect(restTime(0, true)).toBe(0.44);
  expect(restTime(80, false)).toBe(0.44);
});
test('hit stop keeps the approved leg pose in every still', () => {
  expect(runPhase(restTime(80, true), 80, true)).toBeCloseTo(0.34 * 1.4);
  expect(runPhase(restTime(0, true), 0, true)).toBeCloseTo(0.44 * 1.4);
  expect(runPhase(restTime(80, false), 80, false)).toBeCloseTo(0.44 * 1.4);
});
test('the legs stop during the hit stop and run before and after it', () => {
  const at = (u: number) => runPhase(u, 80, true);
  for (const u of [0.32, 0.35, 0.38]) expect(at(u)).toBe(at(0.3));
  expect(at(0.2)).toBeLessThan(at(0.3));
  expect(at(0.45)).toBeGreaterThan(at(0.38));
});

test('the coyote time text never contradicts what happened', () => {
  const text = (type: 'jump' | 'miss', late: number, on = true) => pressText({ type, late }, 120, on);
  expect(text('miss', 120.3)).toBe('Pressed 121 ms after the ledge. The window is 120 ms, so nothing happened.');
  expect(text('miss', 0.3, false)).toBe('Pressed 1 ms after the ledge. Coyote time is off, so nothing happened.');
  expect(text('jump', 0.3)).toBe('Pressed 1 ms after the ledge. Coyote time saved it.');
  expect(text('jump', 119.8)).toBe('Pressed 120 ms after the ledge. Coyote time saved it.');
  expect(text('jump', 0)).toBe('Jumped from the ground, on time.');
});
test('the coyote time replay text matches the figure', () => {
  expect(replayText(20, true)).toBe('Same late jump, pressed 90 ms after the ledge. A 20 ms window is too short, so the coyote falls anyway. Shown slower than real life.');
  expect(replayText(80, true)).toBe('Same late jump, pressed 90 ms after the ledge. An 80 ms window is too short, so the coyote falls anyway. Shown slower than real life.');
  for (let ms = 20; ms <= 250; ms += 10) expect(replayText(ms, true)).toContain(ms === 80 ? '. An 80 ms window' : `. A ${ms} ms window`);
  expect(replayText(120, true)).toBe('Same late jump, pressed 90 ms after the ledge. A 120 ms window catches it. Shown slower than real life.');
  expect(replayText(20, false)).toBe('Without coyote time, a jump pressed 90 ms after the ledge is ignored, so the coyote falls. Shown slower than real life.');
  for (const level of [LEVELS.wide, LEVELS.narrow]) {
    for (let ms = 20; ms <= 250; ms += 10) expect(replayText(ms, true).includes('catches')).toBe(scripted(level, ms).ok);
  }
});
test('the name under the falling coyote is clear of the wall, the path, the zone and the edge of the figure', () => {
  // The largest text of each level: a page of 320 px, and a figure just wide enough for the wide level.
  for (const [level, px] of [[LEVELS.narrow, 460 / 278], [LEVELS.wide, 640 / 430]] as const) {
    const first = level.ground[0]!, wall = first.x + first.w, { pts, press } = scripted(level, 0);
    for (let i = press!.i + TAGS; i <= press!.i + STILL; i++) {
      const { right, base } = underFeet(pts[i]!, px), top = base - 0.72 * 13 * px;
      expect(right - 3.5 * 13 * px - wall, 'the word is about 3.3 times its size').toBeGreaterThan(8);
      expect(top - (first.y + 33), 'the arrow under the zone').toBeGreaterThan(8);
      for (const p of pts) if (p.y - 20 >= top && p.y - 20 <= base) expect(p.x - right).toBeGreaterThan(6);
    }
    expect(underFeet(pts[press!.i + STILL]!, px).base).toBeLessThan(level.H - 4);
  }
});
test('the coyote time label ends before the jump curve', () => {
  for (const level of [LEVELS.wide, LEVELS.narrow]) {
    const first = level.ground[0]!, { pts, press } = scripted(level, 250);
    const curve = pts.slice(press!.i).find((p) => p.y - 20 <= first.y - 68)!; // where it reaches the foot of the label
    expect(curve.x - (first.x + first.w) - LABEL_END).toBeGreaterThan(5);
  }
});

test('squash is strongest on the ground and stretch happens in the air', () => {
  expect(pose(1, 0.3).h).toBeCloseTo(0);
  expect(pose(1, 0.3).s).toBeCloseTo(0.7);
  expect(Math.max(...Array.from({ length: 100 }, (_, i) => pose(i / 100, 0.3).s))).toBeGreaterThan(1);
  expect(pose(0.5, 0.3).s).toBeCloseTo(1);
});
test('squash of 0 never changes the shape', () => {
  for (let q = 0; q <= 2; q += 0.05) expect(pose(q, 0).s).toBeCloseTo(1);
});
test('the squash and stretch text says when each one happens', () => {
  expect(squashText(30, true)).toBe('Flattens by 30% on landing and gets longer when it moves fast. The volume stays the same. Shown 1.5 times slower.');
  expect(squashText(30, false)).toBe('Without it, the shape never changes, so it feels like a stone. Shown 1.5 times slower.');
});

test('the flattened balls at both ends fit inside the figure', () => {
  for (const [W, r] of [[640, 42], [460, 32]] as const) {
    for (let value = 0; value <= 50; value += 5) {
      const half = r / pose(0, value / 100).s;
      expect(inset(W, r, value / 100) - half, `${value}% at ${W}`).toBeGreaterThanOrEqual(8 - 1e-9);
    }
    expect(inset(W, r, 0.3), 'the default keeps the approved figure').toBe(W * 0.12);
  }
});

test('ducking lowers the music by the chosen amount only while the voice speaks', () => {
  const dB = (s: number, amount = 12, on = true) => 20 * Math.log10(musicGain(s, amount, on));
  expect(dB(0.5)).toBeCloseTo(0);
  expect(dB(2)).toBeCloseTo(-12);
  expect(dB(2, 24)).toBeCloseTo(-24);
  expect(dB(3.3)).toBeCloseTo(0);
  expect(dB(2, 12, false)).toBeCloseTo(0);
  expect(voiceLevel(0.5)).toBe(0);
  expect(voiceLevel(2)).toBeGreaterThan(0);
});

test('the music is marked from the start of the drop until it is back at full level', () => {
  for (let dB = 3; dB <= 24; dB++) {
    for (const s of [0, 1, 1.1, 3.21, 4]) expect(ducked(s, dB, true), `${dB} dB at ${s} s`).toBe(false);
    for (const s of [1.11, 1.15, 2, 2.7, 3, 3.19]) expect(ducked(s, dB, true), `${dB} dB at ${s} s`).toBe(true);
    for (let s = 0; s <= 4; s += 0.1) expect(ducked(s, dB, false)).toBe(false);
  }
});
test('the sound drawing marks only the quiet bars of the music', () => {
  const bars = [...readFileSync('src/drawings/sound.svg', 'utf8').matchAll(/x="(\d+)" y="([\d.]+)" width="6" height="([\d.]+)" fill="(#\w+)"/g)]
    .map(([, x, y, height, fill]) => ({ x: Number(x), voice: Number(y) + Number(height) / 2 < 90, fill }));
  expect(bars).toHaveLength(52);
  for (const { x, voice, fill } of bars) expect(fill, `${voice ? 'voice' : 'music'} at ${x}`).toBe(!voice && x >= 106 && x <= 216 ? '#ffc629' : '#141414');
});

test('screen shake starts at the explosion, fades and ends at rest', () => {
  const size = (t: number) => Math.hypot(...offset(t, 8));
  expect(size(-0.01)).toBe(0);
  expect(size(0)).toBeCloseTo(8);
  expect(size(0.15)).toBeCloseTo(4);
  expect(size(FADE)).toBe(0);
  for (let t = 0; t < 0.4; t += 0.01) expect(size(t)).toBeLessThanOrEqual(8);
});
test('screen shake at 0 px does not move', () => expect(offset(0.1, 0).map(Math.abs)).toEqual([0, 0]));
test('the screen shake text says what the camera does', () => {
  expect(shakeText(8, false)).toBe('Without it, the camera stays still when the bomb explodes.');
  expect(shakeText(8, true)).toBe('The camera moves 8 px at most and settles in 0.3\u00a0s.');
  expect(shakeText(0, true)).toBe('At 0 px the camera does not move.');
});
