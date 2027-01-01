import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import ts from 'typescript';
import { speakers } from '../../src/demos/panning';
import { cutoff, kept } from '../../src/demos/low-pass-filter';
import { adaptiveSound } from '../../src/demos/adaptive-music';
import { attackSound } from '../../src/demos/attack';
import { layeringSound } from '../../src/demos/layering';
import type { SoundParts } from '../../src/demos/lib/audio';
import { HOLE, loopSound, ROUND, ROUNDS } from '../../src/demos/loop';
import { stepsSound } from '../../src/demos/pitch-variation';
import { HIT, riserSound } from '../../src/demos/riser';
import { FOUND, stingerSound } from '../../src/demos/stinger';
import { deEsserSound, VOWEL } from '../../src/demos/de-esser';
import { gateSound } from '../../src/demos/noise-gate';
import { plosiveSound } from '../../src/demos/plosive';
import { eqLevel } from '../../src/demos/eq';
import { cutAt, passes } from '../../src/demos/high-pass-filter';
import { CLOSE, CLOSING, PARTS } from '../../src/demos/lib/sound';

const RATE = 48_000;
const START = 0.05; // play() leaves 50 ms before the sound starts
// The site has no page with this module alone, so the test turns the file into JavaScript.
const { outputText } = ts.transpileModule(readFileSync('src/demos/lib/audio.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const module = `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`;

/**
 * Plays the parts into memory instead of the speaker. Curves are the text of functions of s. The echo is JSON.
 * Returns the highest sample of every 10 ms of the figure, its average power there, and the highest sample of what comes after its end.
 * `sides` is how strong each channel is, when there are two.
 * `loud` is how loud people hear it, `harsh` the share of it above 1,500 Hz, and `flat` the part of the time that it spends at its highest level.
 * `bands` is how strong the sound is around each pitch of PARTS, from second `from` on, when it is given.
 */
const render = (page: Page, parts: Record<string, string>, seconds: number, tone = false, from?: number, channels = 1) =>
  page.evaluate(async ({ module, parts, seconds, tone, from, channels, RATE, START, PARTS }) => {
    let made: OfflineAudioContext | undefined;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(channels, RATE * (START + seconds + 0.5), RATE); made = this; }
    } as unknown as typeof AudioContext;
    // A steady tone in the place of the noise shows its level exactly.
    let i = 0, seed = 1;
    if (tone) Math.random = () => 0.5 + 0.5 * Math.sin((2 * Math.PI * 1500 * i++) / RATE);
    else Math.random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647; // the same noise in every run: the highest sample of real noise is luck
    const curves = Object.fromEntries(Object.entries(parts).map(([name, body]) => [name, name === 'echo' || name === 'clip' ? JSON.parse(body) : new Function('s', `return ${body}`)]));
    (await import(module)).soundPlayer().play(curves, seconds);
    const buffer = await made!.startRendering();
    const samples = buffer.getChannelData(0);
    const bands = from === undefined ? [] : await Promise.all(PARTS.map(async (hz) => {
      const ac = new OfflineAudioContext(1, buffer.length, RATE), all = ac.createBufferSource(), band = ac.createBiquadFilter();
      Object.assign(all, { buffer });
      band.type = 'bandpass';
      band.frequency.value = hz;
      band.Q.value = 4;
      all.connect(band).connect(ac.destination);
      all.start();
      const heard = (await ac.startRendering()).getChannelData(0).subarray(Math.round((START + from) * RATE));
      return Math.sqrt(heard.reduce((sum, x) => sum + x * x, 0) / heard.length);
    }));
    const meter = new OfflineAudioContext(1, buffer.length, RATE), all = meter.createBufferSource(), ear = meter.createBiquadFilter(), deep = meter.createBiquadFilter();
    Object.assign(all, { buffer });
    Object.assign(ear, { type: 'highshelf' }).frequency.value = 1500;
    ear.gain.value = 4;
    Object.assign(deep, { type: 'highpass' }).frequency.value = 38;
    all.connect(ear).connect(deep).connect(meter.destination);
    all.start();
    const weighted = (await meter.startRendering()).getChannelData(0);
    const upper = new OfflineAudioContext(1, buffer.length, RATE), whole = upper.createBufferSource();
    Object.assign(whole, { buffer });
    let last: AudioNode = whole;
    for (let n = 0; n < 4; n++) {
      const filter = upper.createBiquadFilter();
      Object.assign(filter, { type: 'highpass' }).frequency.value = 1500;
      last = last.connect(filter);
    }
    last.connect(upper.destination);
    whole.start();
    const rms = (list: Float32Array) => Math.sqrt(list.reduce((sum, x) => sum + x * x, 0) / (seconds * RATE));
    const harsh = rms((await upper.startRendering()).getChannelData(0)) / rms(samples);
    const highest = samples.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
    const peak = (from: number, to: number) => samples.subarray(Math.round(from * RATE), Math.round(to * RATE)).reduce((top, x) => Math.max(top, Math.abs(x)), 0);
    return {
      sides: Array.from({ length: channels }, (_, n) => Math.sqrt(buffer.getChannelData(n).reduce((sum, x) => sum + x * x, 0) / buffer.length)),
      bands,
      loud: rms(weighted),
      harsh,
      flat: samples.reduce((sum, x) => sum + (Math.abs(x) > 0.999 * highest ? 1 : 0), 0) / (seconds * RATE),
      peaks: Array.from({ length: Math.round(seconds * 100) }, (_, n) => peak(START + n / 100, START + (n + 1) / 100)),
      powers: Array.from({ length: Math.round(seconds * 100) }, (_, n) => samples.subarray(Math.round((START + n / 100) * RATE), Math.round((START + (n + 1) / 100) * RATE)).reduce((sum, x) => sum + x * x, 0) / (RATE / 100)),
      before: peak(0, START - 0.001),
      after: peak(START + seconds, START + seconds + 0.5),
    };
  }, { module, parts, seconds, tone, from, channels, RATE, START, PARTS });
const top = (list: number[]) => Math.max(...list);
const sum = (list: number[]) => list.reduce((all, x) => all + x, 0);

for (const part of ['music', 'song', 'voice', 'noise', 'beat', 'rumble', 'chord', 'wind', 'ess', 'birds', 'tone']) {
  test(`${part} plays for 6 seconds and follows its curve`, async ({ page }) => {
    const { peaks, powers, before, after } = await render(page, { [part]: 's < 2 ? 0 : s < 4 ? 1 : 0.25' }, 6);
    // Against the same sound at level 1, at the same moments: two moments of one noise are never equally loud, and a low noise differs most.
    const whole = (await render(page, { [part]: '1' }, 6)).powers;
    const level = (from: number, to: number) => Math.sqrt(sum(powers.slice(from, to)) / sum(whole.slice(from, to)));
    expect(before).toBe(0);
    expect(top(peaks.slice(0, 199)), 'level 0').toBeLessThan(0.001);
    expect(top(peaks.slice(205, 395)), 'level 1').toBeGreaterThan(0.05);
    expect(level(205, 395), 'level 1').toBeCloseTo(1, 2);
    expect(level(405, 595), 'level 0.25').toBeCloseTo(0.25, 2);
    expect(top(peaks.slice(550)), 'the last half second').toBeGreaterThan(0.01);
    expect(after).toBeLessThan(0.0001);
  });
}

test('every part at full level for 6 seconds stays below clipping', async ({ page }) => {
  const { peaks, after } = await render(page, { music: '1', song: '1', voice: '1', noise: '1', beat: '1', rumble: '1' }, 6);
  for (const own of [{ chord: '1' }, { noise: '1', wind: '1', birds: '1' }] as Record<string, string>[]) expect(top((await render(page, own, 6)).peaks)).toBeLessThan(0.95); // these play in one figure only
  expect(top(peaks)).toBeGreaterThan(0.2);
  expect(top(peaks)).toBeLessThan(0.95);
  expect(after).toBeLessThan(0.0001);
});

test('a sound at full level ends softly', async ({ page }) => {
  const { peaks, after } = await render(page, { noise: '1' }, 6, true);
  const [before, first, last] = peaks.slice(-3) as [number, number, number]; // the output falls to 0 in the last 20 ms
  expect(first / before).toBeGreaterThan(0.9);
  expect(last / before).toBeGreaterThan(0.4);
  expect(last / before).toBeLessThan(0.55);
  expect(after).toBeLessThan(0.0001);
});

test('a clap falls smoothly, without steps', async ({ page }) => {
  const fall = (s: number) => Math.exp(-4 * (s - 1));
  const { peaks } = await render(page, { noise: 's < 1 ? 0 : Math.exp(-4 * (s - 1))' }, 6, true);
  expect(top(peaks.slice(0, 99))).toBe(0);
  const full = peaks[102]! / fall(1.02);
  for (let n = 102; n < 250; n++) expect(Math.abs(peaks[n]! / full / fall(n / 100) - 1), `at ${n / 100} s`).toBeLessThan(0.01);
});

test('the low-pass filter plays what its picture shows', async ({ page }) => {
  const sound = { music: '1', song: '1', beat: '1' }, after = CLOSE + CLOSING;
  const full = (await render(page, sound, 5, false, after)).bands;
  let before = full.map(() => 1);
  for (const removed of [20, 60, 80]) {
    const { bands } = await render(page, { ...sound, lowpass: `s < ${CLOSE} ? ${cutoff(0)} : ${cutoff(removed)}` }, 5, false, after);
    const left = bands.map((x, i) => x / full[i]!);
    expect(left[0], `${removed}%: the drum stays`).toBeGreaterThan(0.8);
    expect(Math.abs(left.at(-1)! - kept(PARTS.at(-1)!, after, removed, true)), `${removed}%: the cymbal`).toBeLessThan(0.05);
    for (const i of [2, 3, 4]) expect(left[i], `${removed}% at ${PARTS[i]} Hz`).toBeLessThan(before[i]! + 0.001);
    before = left;
  }
});

test('the high-pass filter plays what its picture shows, and the voice stays', async ({ page }) => {
  const after = CLOSE + CLOSING;
  const heard = async (sound: Record<string, string>) => {
    const full = (await render(page, sound, 5, false, after)).bands;
    const { bands } = await render(page, { ...sound, highpass: `s < ${CLOSE} ? ${cutAt(0)} : ${cutAt(after)}` }, 5, false, after);
    return bands.map((x, i) => x / full[i]!);
  };
  const [rumble] = await heard({ rumble: '1' });
  expect(Math.abs(rumble! - passes(PARTS[0]!, after, true)), 'the rumble').toBeLessThan(0.06);
  const voice = await heard({ voice: '1' });
  for (const i of [1, 2, 3]) expect(voice[i], `the voice at ${PARTS[i]} Hz`).toBeGreaterThan(0.88);
});

test('EQ plays what its picture shows, without clipping', async ({ page }) => {
  const sound = { music: '1', song: '1', beat: '1' }, dB = (x: number) => 20 * Math.log10(x);
  const even = (await render(page, { ...sound, tilt: '0' }, 5, false, 2.3)).bands;
  for (const value of [0, 6, 12]) {
    const { bands, peaks } = await render(page, { ...sound, tilt: `${value - 6}` }, 5, false, 2.3);
    bands.forEach((x, i) => expect(Math.abs(dB(x / even[i]!) - dB(eqLevel(PARTS[i]!, 2.3, value, true))), `${value} dB at ${PARTS[i]} Hz`).toBeLessThan(2)); // a wave stands for a band, and the filter changes along it
    expect(top(peaks), `${value} dB`).toBeLessThan(0.95);
  }
});

test('an echo repeats the sound after each wait, half as loud, with silence between', async ({ page }) => {
  const { peaks } = await render(page, { noise: 's >= 0.15 && s < 0.25 ? 1 : 0', echo: '{"wait":0.4,"copies":3}' }, 2.8, true);
  const at = (s: number) => peaks[Math.round(s * 100)]!;
  for (const i of [1, 2, 3]) {
    expect(at(0.2 + i * 0.4) / at(0.2), `copy ${i}`).toBeCloseTo(0.5 ** i, 2);
    expect(at(0.4 * i), `before copy ${i}`).toBeLessThan(0.01);
  }
  expect(top(peaks.slice(150))).toBeLessThan(0.01);
});

test('panning shares the sound between left and right as its picture shows', async ({ page }) => {
  const heard = async (pan: number) => (await render(page, { noise: '1', pan: `${pan}` }, 2, true, undefined, 2)).sides as [number, number];
  const [, full] = await heard(1);
  for (const place of [0, 60, 100]) {
    const [left, right] = await heard(place / 100), wanted = speakers(place, true);
    expect(left / full, `${place}%, left`).toBeCloseTo(wanted.left, 2);
    expect(right / full, `${place}%, right`).toBeCloseTo(wanted.right, 2);
  }
});

test('clipping cuts more tops with every dB, is rough, and is not louder than the other examples', async ({ page }) => {
  // How loud people hear it, about: the same filters as the usual loudness meters (ITU-R BS.1770), without its gate.
  const listen = async (parts: Record<string, string>) => {
    const { peaks, loud, flat, harsh } = await render(page, parts, 3);
    return { peak: top(peaks), loud: 20 * Math.log10(loud), flat, harsh: 20 * Math.log10(harsh) };
  };
  const others = [
    await listen({ music: '1' }), await listen({ music: '1', song: '1' }), await listen({ music: '1', song: '1', beat: '1' }), await listen({ voice: '1' }),
  ];
  const swell = `0.35 + 0.65 * Math.sin(s / 3 * Math.PI) ** 2`;
  const clean = await listen({ chord: swell, clip: '0' });
  expect(clean.flat, 'nothing is cut without it').toBeLessThan(0.002);
  let before = clean.flat;
  for (let over = 1; over <= 8; over++) {
    const heard = await listen({ chord: swell, clip: `${over}` });
    expect(heard.flat, `${over} dB: more is cut`).toBeGreaterThan(before);
    expect(heard.peak, `${over} dB: the limit does not move`).toBeLessThan(clean.peak * 1.05);
    expect(heard.loud, `${over} dB: not louder than any other example`).toBeLessThanOrEqual(Math.min(...others.map((x) => x.loud)));
    before = heard.flat;
  }
  expect(before, 'at 8 dB').toBeGreaterThan(0.2);
  const rough = await listen({ chord: swell, clip: '6' });
  expect(clean.harsh, 'the clean notes have no high part').toBeLessThan(-45);
  expect(rough.harsh, 'the clipped ones do').toBeGreaterThan(-30);
});

test('ambience is heard under the steps, and far below them', async ({ page }) => {
  const [step, wind, birds] = [await render(page, { noise: '1' }, 2), await render(page, { wind: '0.13' }, 2), await render(page, { birds: '0.26' }, 2)];
  for (const [name, { peaks }] of Object.entries({ wind, birds })) {
    const dB = 20 * Math.log10(top(peaks) / top(step.peaks));
    expect(dB, name).toBeLessThan(-9);
    expect(dB, name).toBeGreaterThan(-22);
  }
});

/** The curves of a figure as text for `render`, one number every 10 ms. */
const written = (parts: SoundParts, seconds: number) => Object.fromEntries(Object.entries(parts).map(([name, curve]) =>
  [name, `[${Array.from({ length: seconds * 100 + 1 }, (_, i) => +(curve as (s: number) => number)(i / 100).toFixed(4))}][Math.round(s * 100)]`]));

test('a bad loop is silent at every join, and a good one is as loud there as before and after it', async ({ page }) => {
  const [good, bad] = [(await render(page, written(loopSound(true), 4.8), 4.8)).peaks, (await render(page, written(loopSound(false), 4.8), 4.8)).peaks];
  const heard = (peaks: number[], from: number, to: number) => top(peaks.slice(Math.round(from * 100), Math.round(to * 100)));
  for (let round = 1; round < ROUNDS; round++) {
    const join = round * ROUND, before = heard(bad, join - HOLE - 0.15, join - HOLE - 0.02);
    expect(heard(bad, join - HOLE + 0.03, join - 0.02) / before, `the hole before round ${round + 1}`).toBeLessThan(0.02);
    const around = heard(good, join - 0.4, join - 0.2);
    for (let s = join - 0.2; s < join + 0.2; s += 0.05) expect(heard(good, s, s + 0.05) / around, `the good loop at ${s.toFixed(2)} s`).toBeGreaterThan(0.4);
  }
});

test('the figures with made sounds are heard and never clip', async ({ page }) => {
  const sounds: [string, SoundParts, number][] = [
    ['attack', attackSound(300, true), 2.4], ['layering', layeringSound(true), 2], ['one layer', layeringSound(false), 2],
    ['steps', stepsSound(30, true), 3.8], ['riser', riserSound(5, true), 6.5], ['loop', loopSound(true), 4.8], ['plosive', plosiveSound(true), 2.5], ['gate', gateSound(-40, true), 4.2], ['a sharp S', deEsserSound(0, true), 3], ['stinger', stingerSound(true), 4], ['adaptive music', adaptiveSound(true), 8],
  ];
  for (const [name, parts, seconds] of sounds) {
    const { peaks } = await render(page, written(parts, seconds), seconds);
    expect(top(peaks), name).toBeGreaterThan(0.1);
    expect(top(peaks), name).toBeLessThan(0.95);
  }
});

test('the riser gets louder until the hit, and the hit is louder than all of it', async ({ page }) => {
  const { peaks } = await render(page, written(riserSound(3, true), 6.5), 6.5);
  const heard = (from: number, to: number) => top(peaks.slice(Math.round(from * 100), Math.round(to * 100)));
  expect(heard(0, HIT - 3.05)).toBeLessThan(0.001);
  expect(heard(HIT - 0.5, HIT - 0.02)).toBeGreaterThan(3 * heard(HIT - 2.9, HIT - 2.4));
  expect(heard(HIT, HIT + 0.3)).toBeGreaterThan(heard(HIT - 0.5, HIT - 0.02));
});

test('a sharp S is as much louder than the rest of the voice as its picture shows', async ({ page }) => {
  const loud = async (parts: Record<string, string>) => 20 * Math.log10((await render(page, parts, 2)).loud);
  const over = (await loud({ ess: '1' })) - (await loud({ voice: `${deEsserSound(0, true).voice!(0.35)}` }));
  expect(Math.abs(over - 20 * Math.log10(1 / VOWEL)), `${over} dB`).toBeLessThan(1);
});

test('the stinger is clearly louder than the music that goes on under it', async ({ page }) => {
  const sound = written(stingerSound(true), 4), { music, ...burst } = sound;
  const during = async (parts: Record<string, string>) => sum((await render(page, parts, 4)).powers.slice((FOUND + 0.05) * 100, (FOUND + 0.5) * 100));
  const over = 10 * Math.log10((await during(burst)) / (await during({ music: music! })));
  expect(over, `${over} dB`).toBeGreaterThan(6);
  expect(over, `${over} dB`).toBeLessThan(15);
});

test('each layer of adaptive music makes it louder, and it ends as quiet as it began', async ({ page }) => {
  const [on, off] = [await render(page, written(adaptiveSound(true), 8), 8), await render(page, written(adaptiveSound(false), 8), 8)];
  const over = (from: number, to: number) => 10 * Math.log10(sum(on.powers.slice(from * 100, to * 100)) / sum(off.powers.slice(from * 100, to * 100)));
  expect(over(0, 1.5)).toBeCloseTo(0);
  expect(over(2, 2.75), 'drums').toBeGreaterThan(2);
  expect(over(3, 5), 'drums and the second tune').toBeGreaterThan(over(2, 2.75) + 0.5);
  expect(over(6.5, 7.9)).toBeCloseTo(0);
});
