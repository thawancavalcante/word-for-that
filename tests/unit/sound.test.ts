import { expect, test } from 'vitest';
import { adaptiveSound, layerLevel, LAYERS as MUSIC } from '../../src/demos/adaptive-music';
import { ambienceSound, call, CALLS, STEPS as FEET, steps, wind } from '../../src/demos/ambience';
import { attackText, END as NOTE_END, noteLevel, rising, START as NOTE_START } from '../../src/demos/attack';
import { clippingSound, clippingText, SECONDS as CLIP_SECONDS, swell, wave } from '../../src/demos/clipping';
import { compressionSound, compressionText, PARTS as SPEECH, pressed } from '../../src/demos/compression';
import { crossfadeSound, crossfadeText, shared, songGains } from '../../src/demos/crossfade';
import { deEsserSound, deEsserText, levelAt, SOUNDS, VOWEL, wave as spoken } from '../../src/demos/de-esser';
import { END, fadeLevel, fadeSound, fadeText, fading } from '../../src/demos/fade-out';
import { COPIES, copyLevel, echoSound, echoText, shout, SHOUT, START } from '../../src/demos/echo';
import { eqLevel, eqSound, eqText, HEAVY } from '../../src/demos/eq';
import { passes, rumbleSound, highPassText } from '../../src/demos/high-pass-filter';
import type { Pen } from '../../src/demos/lib/shared';
import { CLOSE, CLOSING, levelBars, PARTS, toneRows } from '../../src/demos/lib/sound';
import { LAYERS, layeringSound, START as LAYERS_START, together } from '../../src/demos/layering';
import { HOLE, loopSound, loopText, ROUND, roundLevel, ROUNDS } from '../../src/demos/loop';
import { PICKS, pitchOf, pitchText, stepsSound, STEPS as WALK } from '../../src/demos/pitch-variation';
import { HIT, riserLevel, riserPitch, riserSound, riserText } from '../../src/demos/riser';
import { gateBars, gated, gateSound, gateText, noise, WORDS as SPOKEN } from '../../src/demos/noise-gate';
import { plosiveSound, SECONDS as PLEA, THUMP, thump, voice, wave as plosiveWave, WORDS as PLEASE } from '../../src/demos/plosive';
import { FOUND, stingerLevel, stingerSound } from '../../src/demos/stinger';
import { changes, clipBars, normalizationSound, normalizationText, WORDS } from '../../src/demos/normalization';
import { cutoff, filterSound, filterText, kept } from '../../src/demos/low-pass-filter';
import { panSound, panText, speakers, stepping, STEPS } from '../../src/demos/panning';
import { heard, reverbSound, reverbText, roomSize, STEP_END, stepLevel } from '../../src/demos/reverb';

const LENGTHS = [0.5, 1, 1.5, 2, 2.5, 3];
const TAILS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
const moments = (end: number) => Array.from({ length: end * 100 + 1 }, (_, i) => i / 100);

test('the crossfade keeps the total level and never leaves 0 to 1', () => {
  for (const length of LENGTHS) {
    for (const s of moments(6)) {
      const { first, next } = songGains(s, length, true);
      expect(first ** 2 + next ** 2, `${length} s at ${s}`).toBeCloseTo(1);
      for (const level of [first, next]) expect(level >= 0 && level <= 1).toBe(true);
    }
  }
});
test('the crossfade is as long as the control says', () => {
  for (const length of LENGTHS) {
    const both = moments(6).filter((s) => shared(s, length, true));
    expect(both.at(-1)! - both[0]!).toBeGreaterThan(length - 0.03);
    expect(both.at(-1)! - both[0]!).toBeLessThan(length);
    expect(songGains(3 - length / 2, length, true)).toEqual({ first: 1, next: 0 });
    expect(songGains(3 + length / 2, length, true).next).toBe(1);
  }
});
test('without the crossfade the songs never overlap, and there is a silence of one second', () => {
  const gains = moments(6).map((s) => songGains(s, 1.5, false));
  expect(gains.filter(({ first, next }) => first > 0 && next > 0)).toEqual([]);
  expect(gains.filter(({ first, next }) => !first && !next)).toHaveLength(100);
  expect(moments(6).filter((s) => shared(s, 1.5, false))).toEqual([]);
});
test('the player gets the first song first, then the next one, with a silence between them only when off', () => {
  const at = (s: number, on: boolean) => {
    const { music, song, voice, noise } = crossfadeSound(1.5, on);
    expect([voice, noise]).toEqual([undefined, undefined]);
    return [music!(s), song!(s)];
  };
  for (const on of [true, false]) {
    expect(at(1, on)).toEqual([1, 0]);
    expect(at(5, on)[0]).toBeCloseTo(0);
    expect(at(5, on)[1]).toBe(1);
  }
  for (const level of at(3, true)) expect(level).toBeCloseTo(Math.SQRT1_2);
  expect(at(2.5, false)).toEqual([0, 0]);
});
test('the crossfade text says the length, or what is missing', () => {
  expect(crossfadeText(0.5, true)).toBe('For 0.5 s, both songs play: one gets quieter while the other gets louder. Together they stay as loud as one.');
  expect(crossfadeText(0.5, false)).toBe('Without it, the first song stops, and there is a silence before the next one starts.');
});

test('the reverb falls 60 dB in the time of the control', () => {
  for (const seconds of TAILS) {
    const dB = (s: number) => 20 * Math.log10(stepLevel(STEP_END + s, seconds, true));
    expect(dB(0) - dB(seconds), `${seconds} s`).toBeCloseTo(60);
    expect(dB(0) - dB(seconds / 2), `half of ${seconds} s`).toBeCloseTo(30);
  }
});
test('the bars of the reverb end when its time ends', () => {
  for (const seconds of TAILS) {
    const height = (s: number) => heard(stepLevel(STEP_END + s, seconds, true));
    expect(height(seconds * 0.95)).toBeGreaterThan(0.02);
    expect(height(seconds + 0.001)).toBe(0);
  }
});
test('the reverb is silent at the end of the sound, and every level stays in 0 to 1', () => {
  for (const seconds of TAILS) {
    expect(stepLevel(STEP_END + seconds + 0.5, seconds, true)).toBeLessThan(0.0004);
    for (const s of moments(5)) {
      for (const on of [true, false]) {
        const level = stepLevel(s, seconds, on);
        expect(level >= 0 && level <= 1).toBe(true);
      }
    }
  }
});
test('the step itself is the same with and without the reverb, and alone it stops at once', () => {
  for (const s of moments(STEP_END - 0.01)) expect(stepLevel(s, 2, true)).toBe(stepLevel(s, 2, false));
  expect(stepLevel(STEP_END + 0.011, 2, false)).toBe(0);
});
test('the player gets the step with its reverb, or the step alone when off', () => {
  for (const seconds of TAILS) {
    const on = reverbSound(seconds, true), off = reverbSound(seconds, false);
    for (const { music, song, voice } of [on, off]) expect([music, song, voice]).toEqual([undefined, undefined, undefined]);
    expect([on.noise!(0.35), off.noise!(0.35)].every((level) => level > 0.5)).toBe(true);
    expect(on.noise!(STEP_END + seconds / 2)).toBeGreaterThan(0.005);
    expect(off.noise!(STEP_END + seconds / 2)).toBe(0);
  }
});
test('a longer reverb has a bigger room', () => {
  const sizes = TAILS.map(roomSize);
  expect(sizes[0]).toBe(0);
  expect(sizes.at(-1)).toBe(1);
  sizes.slice(1).forEach((size, i) => expect(size).toBeGreaterThan(sizes[i]!));
});
test('the reverb text says how long the sound stays', () => {
  expect(reverbText(2, true)).toBe('The step is short, but its sound fades away over 2 s. The longer it takes, the bigger the room seems.');
  expect(reverbText(2, false)).toBe('Without it, the sound stops together with the step, as if there were no room around it.');
});

test('the fade out falls in a straight line, as long as the control says, and ends in silence', () => {
  for (let length = 0.5; length <= 4.5; length += 0.5) {
    expect(fadeLevel(END - length, length, true)).toBe(1);
    expect(fadeLevel(END - length / 2, length, true)).toBeCloseTo(0.5);
    expect(fadeLevel(END, length, true)).toBe(0);
    for (const s of moments(6)) expect(fading(s, length, true), `${length} s at ${s}`).toBe(fadeLevel(s, length, true) > 0 && fadeLevel(s, length, true) < 1);
  }
});
test('without the fade out the music is at full volume until it stops, at the same moment', () => {
  expect(fadeLevel(END - 0.06, 2, false)).toBe(1);
  expect(fadeLevel(END, 2, false)).toBe(0);
  expect(moments(6).some((s) => fading(s, 2, false))).toBe(false);
});
test('the player gets the music of the picture', () => {
  for (const on of [true, false]) {
    const { music, song, ...rest } = fadeSound(2, on);
    expect(rest).toEqual({});
    for (const s of moments(6)) expect([music!(s), song!(s)]).toEqual([fadeLevel(s, 2, on), fadeLevel(s, 2, on)]);
  }
});
test('the fade out text says when the value is too small or too big', () => {
  expect(fadeText(2, true)).toBe('Over the last 2 s, the music gets quieter until it is gone.');
  expect(fadeText(0.5, true)).toContain('almost feels like a cut');
  expect(fadeText(4.5, true)).toContain('almost the whole song');
});

const REMOVED = Array.from({ length: 9 }, (_, i) => i * 10);
const after = CLOSE + CLOSING;
test('the low-pass filter keeps the lowest wave, and never removes more of a low wave than of a higher one', () => {
  for (const removed of REMOVED) {
    const left = PARTS.map((hz) => kept(hz, after, removed, true));
    expect(left[0], `${removed}%`).toBeGreaterThan(0.9);
    left.slice(1).forEach((level, i) => expect(level).toBeLessThanOrEqual(left[i]!));
  }
});
test('every step of the low-pass filter visibly changes a wave', () => {
  for (const removed of REMOVED.slice(1)) {
    const change = PARTS.map((hz) => kept(hz, after, removed - 10, true) - kept(hz, after, removed, true));
    expect(Math.max(...change), `${removed}%`).toBeGreaterThan(0.1);
  }
});
test('every 20% of the low-pass filter removes one wave more, counted from the top, as its text says', () => {
  for (const waves of [0, 1, 2, 3, 4]) {
    const gone = PARTS.map((hz) => kept(hz, after, waves * 20, true) < 0.1);
    expect(gone, `${waves * 20}%`).toEqual(PARTS.map((_, i) => i >= PARTS.length - waves));
  }
  for (const [i, removed] of [[4, 10], [3, 30], [2, 50], [1, 70]] as const) expect(kept(PARTS[i]!, after, removed, true), `${removed}%`).toBeCloseTo(0.5, 0.8);
});
test('nothing is removed before the filter closes, at 0%, or without it', () => {
  for (const hz of PARTS) {
    expect(kept(hz, CLOSE, 80, true)).toBe(1);
    expect(kept(hz, after, 0, true)).toBe(1);
    expect(kept(hz, after, 80, false)).toBe(1);
  }
  expect([filterSound(0, true).lowpass, filterSound(60, false).lowpass]).toEqual([undefined, undefined]);
});
test('the player gets the filter of the picture', () => {
  const { lowpass } = filterSound(60, true);
  expect(lowpass!(0)).toBe(cutoff(0));
  expect(lowpass!(after)).toBeCloseTo(cutoff(60));
});
test('the low-pass filter text agrees with the waves', () => {
  for (const removed of REMOVED.slice(1)) {
    const text = filterText(removed, true), [, tune, , , top] = PARTS.map((hz) => kept(hz, after, removed, true));
    expect(text).toContain(`removes the top ${removed}% of the pitch range`);
    expect(text.includes('cymbal gets softer'), `${removed}%`).toBe(top! > 0.3);
    if (text.includes('cymbal is gone')) expect(top).toBeLessThan(0.05);
    expect(text.includes('too muffled'), `${removed}%`).toBe(tune! < 0.3);
  }
});

test('the high-pass filter removes the rumble and leaves the voice', () => {
  const [rumble, ...voice] = PARTS.map((hz) => passes(hz, after, true));
  expect(rumble).toBeLessThan(0.25);
  for (const level of voice) expect(level).toBeGreaterThan(0.9);
  for (const hz of PARTS) for (const level of [passes(hz, CLOSE, true), passes(hz, after, false)]) expect(level).toBe(1);
});
test('the player gets the high-pass filter only when it is on, over the same sounds', () => {
  const { highpass, ...on } = rumbleSound(true);
  expect(highpass!(0)).toBeLessThan(20);
  expect(highpass!(after)).toBeCloseTo(200);
  expect(Object.keys(on)).toEqual(['voice', 'rumble']);
  expect(Object.keys(rumbleSound(false))).toEqual(['voice', 'rumble']);
  expect(highPassText(false)).toContain('covers the voice');
});

const TURNS = [0, 2, 4, 6, 8, 10, 12];
test('EQ turns the high waves up and the low ones down, and never the middle one', () => {
  for (const dB of TURNS.slice(1)) {
    const change = PARTS.map((hz) => 20 * Math.log10(eqLevel(hz, after, dB, true) / eqLevel(hz, CLOSE, dB, true)));
    [-dB, -dB / 2, 0, dB / 2, dB].forEach((wanted, i) => expect(change[i]).toBeCloseTo(wanted));
  }
  for (const hz of PARTS) expect(eqLevel(hz, after, HEAVY, true), 'the recording is even').toBeCloseTo(1);
});
test('neighbour waves of the EQ never touch', () => {
  for (const dB of TURNS) {
    const tall = PARTS.map((hz) => eqLevel(hz, after, dB, true) * 0.7 * 0.4); // parts of the distance between two waves
    tall.slice(1).forEach((x, i) => expect(x + tall[i]!, `${dB} dB`).toBeLessThan(0.98));
  }
});
test('without EQ, the player gets the heavy recording of the picture', () => {
  for (const s of [0, after]) expect(eqSound(8, false).tilt!(s)).toBe(-HEAVY);
  expect(eqSound(8, true).tilt!(after)).toBe(8 - HEAVY);
});
test('the EQ text judges the balance of the drum and the cymbal', () => {
  for (const dB of TURNS) {
    const text = eqText(dB, true), more = 20 * Math.log10(eqLevel(PARTS[4]!, after, dB, true) / eqLevel(PARTS[0]!, after, dB, true));
    expect(text.includes('equally well'), `${dB} dB`).toBe(Math.abs(more) < 5);
    expect(text.includes('too much'), `${dB} dB`).toBe(more > 5);
  }
});

const WAITS = Array.from({ length: 16 }, (_, i) => (i + 1) * 50);
test('each copy of the echo is half as loud as the one before, and the last one is over before the figure ends', () => {
  for (const wait of WAITS) {
    const middle = START + SHOUT / 2, copy = (i: number) => copyLevel(middle + (i * wait) / 1000, wait, true);
    if (wait > 100) for (let i = 1; i <= COPIES; i++) expect(copy(i), `${wait} ms`).toBeCloseTo(0.5 ** i);
    expect(copyLevel(2.75, wait, true)).toBe(0);
    expect(copyLevel(middle + wait / 1000, wait, false)).toBe(0);
  }
});
test('the echo text says that the copies melt together exactly when there is no silence between them', () => {
  for (const wait of WAITS) {
    const silence = moments(1).some((s) => s > START && s < START + wait / 1000 && !shout(s) && !copyLevel(s, wait, true));
    expect(echoText(wait, true).includes('one long sound'), `${wait} ms`).toBe(!silence);
  }
});
test('the player gets the echo of the picture, or the shout alone', () => {
  expect(echoSound(400, true).echo).toEqual({ wait: 0.4, copies: COPIES });
  expect(Object.keys(echoSound(400, false))).toEqual(['voice']);
});

const PLACES = Array.from({ length: 11 }, (_, i) => i * 10);
test('panning moves the sound to the right speaker, and the two together stay as loud', () => {
  expect(speakers(0, true).left).toBeCloseTo(speakers(0, true).right);
  expect(speakers(100, true).left).toBeCloseTo(0);
  PLACES.forEach((place, i) => {
    const { left, right } = speakers(place, true), before = PLACES[i - 1];
    expect(left ** 2 + right ** 2).toBeCloseTo(1);
    if (before !== undefined) expect(left).toBeLessThan(speakers(before, true).left);
    expect(speakers(place, false)).toEqual(speakers(0, true));
  });
});
test('the player gets the steps of the picture, panned only when it is on', () => {
  expect(panSound(60, true).pan!(1)).toBe(0.6);
  expect(panSound(60, false).pan!(1)).toBe(0);
  for (const at of STEPS) expect([stepping(at - 0.01), stepping(at)]).toEqual([0, 1]);
});
test('the panning text says that a speaker is silent only when it is', () => {
  for (const place of PLACES) expect(panText(place, true).includes('silent'), `${place}%`).toBe(speakers(place, true).left < 0.01);
  expect(panText(0, false)).toBe(panText(0, true)); // the coyote is in the middle, so nothing is wrong
});

const loudness = (level: number) => 20 * Math.log10(level);
test('normalization changes a whole clip by one amount, and the loudest part of every clip ends at the same level', () => {
  for (let space = 1; space <= 12; space++) {
    const bars = clipBars(space, true);
    [0, 1, 2].forEach((clip) => {
      const own = bars.slice(clip * WORDS.length, (clip + 1) * WORDS.length);
      expect(loudness(Math.max(...own.map((bar) => bar.after)))).toBeCloseTo(-space);
      for (const { before, after } of own) expect(loudness(after / before), `clip ${clip + 1}`).toBeCloseTo(changes(space)[clip]!);
    });
  }
  for (const { before, after } of clipBars(3, false)) expect(after).toBe(before);
  expect(normalizationText(12, true)).toContain('quiet');
});
test('the player gets the levels of the bars, with silence between the clips', () => {
  for (const on of [true, false]) {
    const { voice, ...rest } = normalizationSound(3, on);
    expect(rest).toEqual({});
    for (const { s, after } of clipBars(3, on)) expect(voice!(s)).toBe(after);
    expect(voice!(1.5)).toBe(0);
  }
});

const PRESSES = [0, 2, 4, 6, 8, 10, 12];
test('compression turns the loudest part down by its value, louder parts by more, and the whispers not at all', () => {
  const [whisper, shout, again] = SPEECH.map(({ bars }) => bars) as [number[], number[], number[]];
  for (const dB of PRESSES) {
    expect(loudness(pressed(1, dB, true))).toBeCloseTo(-dB);
    for (const level of [...whisper, ...again]) expect(pressed(level, dB, true)).toBe(level);
    const down = [...shout].sort((a, b) => a - b).map((level) => level / pressed(level, dB, true));
    down.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(down[i]! - 1e-9));
    expect(pressed(Math.min(...shout), dB, true), `${dB} dB: the shout stays above the whisper`).toBeGreaterThan(Math.max(...whisper, ...again));
    expect(pressed(1, dB, false)).toBe(1);
  }
  expect(compressionText(12, true)).toContain('flat');
});
test('the player gets the compressed levels of the picture', () => {
  expect(compressionSound(6, true).voice!(1.75)).toBeCloseTo(pressed(1, 6, true));
  expect(compressionSound(6, false).voice!(1.75)).toBe(1);
  expect(compressionSound(6, true).voice!(1.35)).toBe(0);
});

test('without clipping the wave fits, and with it the text tells how much is cut', () => {
  const cut = (over: number, on: boolean) => moments(CLIP_SECONDS).filter((s) => swell(s) * (on ? 10 ** (over / 20) : 1) > 1.0001).length / (CLIP_SECONDS * 100);
  for (let over = 1; over <= 8; over++) {
    expect(cut(over, false)).toBe(0);
    for (const s of moments(CLIP_SECONDS)) expect(Math.abs(wave(s, over, false))).toBeLessThanOrEqual(1);
    expect(cut(over, true)).toBeGreaterThan(0.1);
    expect(clippingText(over, true).includes('Most of it'), `${over} dB`).toBe(cut(over, true) > 0.5);
    expect(clippingSound(over, true).clip).toBe(over);
    expect(clippingSound(over, false).clip).toBe(0);
  }
});

test('the ambience never stops, is always far below a step, and is gone when off', () => {
  for (const s of moments(4)) {
    expect(wind(s)).toBeGreaterThan(0.09);
    expect(Math.max(wind(s), call(s))).toBeLessThan(0.3);
  }
  for (const at of FEET) expect(steps(at)).toBe(1);
  expect(steps(2.85)).toBe(0);
  for (const at of CALLS) expect(steps(at), 'a call is not over a loud step').toBeLessThan(0.2);
  expect(Object.keys(ambienceSound(false))).toEqual(['noise']);
  expect(ambienceSound(true)).toMatchObject({ wind, birds: call });
});

test('the note starts at the same moment for every attack, reaches full level after the value, and holds it', () => {
  for (let ms = 0; ms <= 1000; ms += 50) {
    const full = NOTE_START + ms / 1000;
    expect(noteLevel(NOTE_START - 0.001, ms, true)).toBe(0);
    expect(noteLevel(NOTE_START + 0.01, ms, true)).toBeGreaterThan(0);
    expect(noteLevel(full, ms, true), `${ms} ms`).toBeCloseTo(1);
    if (ms) expect(noteLevel(NOTE_START + ms / 2000, ms, true)).toBeCloseTo(0.5);
    expect(noteLevel(1.8, ms, true)).toBe(1);
    expect(noteLevel(NOTE_START, ms, false)).toBe(1);
    for (const s of moments(2)) expect(rising(s, ms, true), `${ms} ms at ${s}`).toBe(s >= NOTE_START && s < full);
  }
  expect(NOTE_END - NOTE_START).toBeGreaterThan(1.5);
  expect(attackText(1000, true)).toContain('1,000 ms');
});

test('all layers start at the same moment, and together they are louder and longer than the first one alone', () => {
  for (const { level } of LAYERS) expect([level(LAYERS_START - 0.001), level(LAYERS_START) > 0.4]).toEqual([0, true]);
  for (const s of moments(2).filter((s) => s >= LAYERS_START)) {
    expect(together(s, true)).toBeGreaterThan(Math.max(...LAYERS.map(({ level }) => level(s))));
    expect(together(s, false)).toBe(LAYERS[0]!.level(s));
  }
  expect(Object.keys(layeringSound(true))).toEqual(['noise', 'rumble', 'wind']);
  expect(Object.keys(layeringSound(false))).toEqual(['noise']);
});

test('pitch variation reaches its value on both sides, never passes it, and has no pattern of high and low', () => {
  for (let value = 0; value <= 30; value += 5) {
    const pitches = PICKS.map((_, i) => pitchOf(i, value, true));
    expect(Math.max(...pitches)).toBeCloseTo(1 + value / 100);
    expect(Math.min(...pitches)).toBeCloseTo(1 - value / 100);
    WALK.forEach((at, i) => expect(stepsSound(value, true).pitch!(at) / stepsSound(value, false).pitch!(at)).toBeCloseTo(pitches[i]!));
  }
  expect(new Set(PICKS).size).toBe(PICKS.length);
  const turns = PICKS.slice(1).map((pick, i) => Math.sign(pick - PICKS[i]!));
  expect(turns.some((turn, i) => turn === turns[i - 1])).toBe(true);
  expect(pitchText(0, false)).toContain(`all ${WALK.length} steps`);
});

test('the good loop joins at one level, and the bad one has a hole at the end of every round', () => {
  const { wind } = loopSound(true), broken = loopSound(false).wind!;
  expect(roundLevel(ROUND - 1e-6, true).wind).toBeCloseTo(roundLevel(0, true).wind);
  for (let round = 1; round < ROUNDS; round++) {
    for (const s of [-HOLE, -HOLE / 2, -0.001, 0, 0.1]) expect(wind!(round * ROUND + s)).toBeGreaterThan(0.3);
    expect(broken(round * ROUND - HOLE / 2)).toBe(0);
    expect(broken(round * ROUND + 0.001)).toBeGreaterThan(0.3);
  }
  for (const on of [true, false]) expect(loopText(on)).toContain(`plays ${ROUNDS} times`);
});

test('the riser gets louder and higher until the hit, which comes at the same moment for every value', () => {
  for (let length = 0.5; length <= 5; length += 0.5) {
    const times = Array.from({ length: 20 }, (_, i) => HIT - length + (length * i) / 20 + 0.001);
    times.slice(1).forEach((s, i) => {
      expect(riserLevel(s, length, true)).toBeGreaterThan(riserLevel(times[i]!, length, true));
      expect(riserPitch(s, length, true)).toBeGreaterThan(riserPitch(times[i]!, length, true));
    });
    expect([riserLevel(HIT - length - 0.01, length, true), riserLevel(HIT, length, true)]).toEqual([0, 0]);
    expect([riserSound(length, true).noise!(HIT - 0.01), riserSound(length, true).noise!(HIT)]).toEqual([0, 1]);
    expect(riserText(length, true).includes('too short')).toBe(length < 1);
  }
  expect(riserSound(3, false).tone).toBeUndefined();
});

test('only the words with a P or a B have a thump, far taller than the voice, and the words stay the same without it', () => {
  const times = moments(PLEA), tall = (from: number, to: number, on: boolean) => Math.max(...times.filter((s) => s >= from && s < to).map((s) => Math.abs(plosiveWave(s, on))));
  const bursts = PLEASE.filter(({ air }) => air !== undefined), others = PLEASE.filter(({ air }) => air === undefined);
  expect(bursts.map(({ text }) => text[0]!.toLowerCase())).toEqual(['p', 'b']);
  for (const { air, to } of bursts) expect(tall(air!, to, true)).toBeGreaterThan(2 * tall(air!, to, false));
  for (const { from, to } of others) expect(tall(from, to, true)).toBe(tall(from, to, false));
  expect(times.filter((s) => thump(s, true) !== undefined).length / 100).toBeCloseTo(2 * THUMP, 1);
  expect(times.some((s) => thump(s, false) !== undefined)).toBe(false);
  for (const s of times) expect(plosiveSound(true).voice!(s)).toBe(plosiveSound(false).voice!(s));
  expect(plosiveSound(false).tone).toBeUndefined();
  for (const { from, to } of PLEASE) expect(voice((from + to) / 2)).toBeCloseTo(1);
});

test('the gate turns down only what is quieter than its level, and its text says what that is', () => {
  const hiss = moments(4).map(noise), whisper = SPOKEN[1]!.bars, voices = SPOKEN.flatMap(({ bars }) => bars);
  const down = (list: number[], level: number) => list.filter((dB) => gated(dB, level, true) < dB).length / list.length;
  for (let level = -60; level <= -20; level += 5) {
    const text = gateText(level, true);
    expect(text.includes('it stays'), `${level} dB`).toBe(down(hiss, level) === 0);
    expect(text.includes('comes and goes'), `${level} dB`).toBe(down(hiss, level) > 0 && down(hiss, level) < 1);
    expect(text.includes('pass.'), `${level} dB`).toBe(down(hiss, level) === 1 && down(voices, level) === 0);
    expect(text.includes('parts of the whisper'), `${level} dB`).toBe(down(whisper, level) > 0 && down(whisper, level) < 1);
    expect(text.includes('whole whisper'), `${level} dB`).toBe(down(whisper, level) === 1);
    expect(down(SPOKEN[0]!.bars, level), 'the voice always passes').toBe(0);
  }
  expect(gateBars(-20, false).every(({ before, after }) => before === after)).toBe(true);
  const [open, closed] = [gateSound(-40, false), gateSound(-40, true)];
  expect(20 * Math.log10(closed.wind!(1.7) / open.wind!(1.7))).toBeCloseTo(-24);
  expect(closed.wind!(0.85), 'the noise under a word stays').toBe(open.wind!(0.85));
  expect(closed.voice!(2.45)).toBe(open.voice!(2.45));
});

test('the de-esser turns down each S by its value, and no other sound', () => {
  for (let dB = 0; dB <= 12; dB += 2) {
    for (const { from, to, sharp } of SOUNDS) {
      const s = (from + to) / 2, ratio = levelAt(s, dB, true).level / levelAt(s, dB, false).level;
      expect(20 * Math.log10(ratio), `${dB} dB at ${s} s`).toBeCloseTo(sharp ? -dB : 0);
    }
    const text = deEsserText(dB, true), level = 10 ** (-dB / 20) / VOWEL; // of an S, against the other sounds
    expect(text.includes('fits into'), `${dB} dB`).toBe(level > 0.75 && level < 1.3);
    expect(text.includes('so soft'), `${dB} dB`).toBe(level < 0.75);
  }
  for (const s of moments(2)) expect(Math.abs(spoken(s, 0, true))).toBeLessThanOrEqual(1);
  const { voice: vowels, ess } = deEsserSound(6, true);
  for (const s of moments(2)) expect(vowels!(s) * ess!(s), 'never both').toBe(0);
});

test('the stinger is one short burst that starts when the diamond is found, and the music does not change', () => {
  const heard = moments(4).filter((s) => stingerLevel(s, true) > 0);
  expect(heard[0]).toBeCloseTo(FOUND, 1);
  expect(heard.at(-1)! - heard[0]!).toBeGreaterThan(0.8); // the prompt says about 1 second
  expect(heard.at(-1)! - heard[0]!).toBeLessThan(1.2);
  expect(heard, 'one burst, without a hole').toHaveLength(Math.round((heard.at(-1)! - heard[0]!) * 100) + 1);
  const [on, off] = [stingerSound(true), stingerSound(false)];
  for (const s of moments(4)) expect(on.music!(s)).toBe(off.music!(s));
  expect(Object.keys(off)).toEqual(['music']);
});

test('adaptive music: layers join one by one near the enemy, leave in the other order, and the tune never changes', () => {
  const playing = (s: number) => MUSIC.filter((_, i) => layerLevel(i, s, true) > 0).length;
  const counts = moments(8).map(playing).filter((n, i, all) => n !== all[i - 1]);
  expect(counts).toEqual([1, 2, 3, 2, 1]);
  for (const s of moments(8)) {
    expect(MUSIC.filter((_, i) => layerLevel(i, s, false) > 0)).toHaveLength(1);
    expect(adaptiveSound(true).music!(s)).toBe(adaptiveSound(false).music!(s));
  }
  for (const i of [1, 2]) expect([layerLevel(i, 4, true), layerLevel(i, 4 - MUSIC[i]!.near, true)], 'full on a beat').toEqual([1, 1]);
  expect(Object.keys(adaptiveSound(false))).toEqual(['music']);
});

test('bars and waves inside something that fades fade with it, and put the alpha back', () => {
  const drawnAt = (whole: number) => {
    const seen: number[] = [], c = { globalAlpha: whole, fillStyle: '', fillRect: () => { seen.push(c.globalAlpha); } };
    const pen = { c, line: () => { seen.push(c.globalAlpha); } } as unknown as Pen;
    levelBars(pen, [{ s: 1, before: 1, after: 0.5 }, { s: 3, before: 0.5, after: 1 }], { x: (s) => s, y: 100, height: 50, width: 4, now: 2 });
    expect(c.globalAlpha).toBe(whole);
    toneRows(pen, { x0: 0, x1: 100, high: 0, low: 100, seconds: 5, now: 2, gain: (hz) => (hz > 1000 ? 0.5 : 1) });
    expect(c.globalAlpha).toBe(whole);
    return seen;
  };
  const full = drawnAt(1);
  expect(new Set(full).size).toBeGreaterThan(2);
  drawnAt(0.5).forEach((alpha, i) => expect(alpha).toBeCloseTo(full[i]! / 2));
});
