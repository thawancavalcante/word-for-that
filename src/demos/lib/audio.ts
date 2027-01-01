/** Synthesised tunes, "voice", noise, beat and rumble for sound figures, without audio files. */
const STEP = 1 / 40;
const BEAT = 0.25; // seconds; both tunes share it
const NOTES = [220, 277, 330, 440, 330, 277];
const NOTE = 0.42; // seconds one note lasts
/** The second tune: frequency and length in beats. Same key as NOTES, and 12 beats, so it fits over them. */
const SONG = [[659, 3], [740, 1], [659, 2], [554, 3], [494, 1], [440, 2]] as const;
const LEVEL = 0.5;
const CLIPPED = 0.11; // level of a clipped sound: flat tops are louder than round ones of the same height
const FADE = 0.02; // seconds; cutting a wave at full level is heard as a click

type Curve = (second: number) => number; // 0 to 1

/** What to play, each with its level over time. A part that is left out is not made at all. */
export interface SoundParts {
  music?: Curve;
  song?: Curve; // a second tune, in the key and tempo of the music
  voice?: Curve; // starts to speak where the curve leaves 0
  noise?: Curve; // a clap or a footstep, and its tail in the room
  beat?: Curve; // a low drum and a high cymbal, in the tempo of the music
  rumble?: Curve; // a low, steady noise, like a truck outside
  chord?: Curve; // two clean, steady notes, so that any damage to them is easy to hear
  wind?: Curve; // a soft, steady noise, as in trees
  ess?: Curve; // the sharp S of a voice
  birds?: Curve; // a high whistle: one short level is one call
  tone?: Curve; // one plain note, for a sound whose pitch changes
  pitch?: (second: number) => number; // the pitch of that note, in Hz
  lowpass?: (second: number) => number; // a filter over all of the above: where it starts to remove, in Hz
  highpass?: (second: number) => number; // the same, for the low part
  clip?: number; // pushes all of the above this many dB over the limit, and what does not fit is cut off
  echo?: { wait: number; copies: number }; // repeats all of the above every `wait` seconds, each time half as loud
  pan?: Curve; // where all of the above comes from: 0 is the middle, 1 the right speaker alone
  tilt?: (second: number) => number; // an EQ over all of the above, in dB: the high part goes up by it, the low part down
}

type Play = (ac: AudioContext, out: AudioNode, start: number, seconds: number, curve: Curve) => void;

/** Sets the level every millisecond, with straight lines between, so that a fast fall has no audible steps. */
function follow(gain: AudioParam, start: number, seconds: number, curve: Curve) {
  const last = Math.round(seconds * 1000);
  gain.setValueCurveAtTime(Float32Array.from({ length: last + 1 }, (_, i) => curve((i / last) * seconds)), start, seconds);
}

const playMusic: Play = (ac, out, start, seconds, curve) => {
  const band = ac.createGain();
  band.connect(out);
  for (let s = 0; s <= seconds; s += STEP) band.gain.setValueAtTime(0.5 * curve(s), start + s);
  for (let i = 0; i * BEAT + NOTE <= seconds; i++) {
    const at = start + i * BEAT;
    const note = ac.createOscillator();
    const shape = ac.createGain();
    note.type = 'triangle';
    note.frequency.value = NOTES[i % NOTES.length]!;
    shape.gain.setValueAtTime(0.7, at);
    shape.gain.exponentialRampToValueAtTime(0.01, at + 0.4);
    note.connect(shape).connect(band);
    note.start(at);
    note.stop(at + NOTE);
  }
};

/** Long, soft notes like a clarinet, against the short plucked ones of the music. */
const playSong: Play = (ac, out, start, seconds, curve) => {
  const soft = ac.createBiquadFilter();
  const band = ac.createGain();
  soft.type = 'lowpass';
  soft.frequency.value = 1600;
  soft.connect(band).connect(out);
  follow(band.gain, start, seconds, (s) => 0.12 * curve(s));
  for (let i = 0, s = 0; s < seconds - 0.1; i++) {
    const [frequency, beats] = SONG[i % SONG.length]!;
    const at = start + s, end = start + Math.min(s + beats * BEAT, seconds);
    const note = ac.createOscillator();
    const shape = ac.createGain();
    note.type = 'square';
    note.frequency.value = frequency;
    shape.gain.setValueAtTime(0, at);
    shape.gain.linearRampToValueAtTime(1, at + 0.03);
    shape.gain.linearRampToValueAtTime(0.7, end - 0.05);
    shape.gain.linearRampToValueAtTime(0, end);
    note.connect(shape).connect(soft);
    note.start(at);
    note.stop(end);
    s += beats * BEAT;
  }
};

const playVoice: Play = (ac, out, start, seconds, curve) => {
  const throat = ac.createOscillator();
  const mouth = ac.createBiquadFilter();
  const level = ac.createGain();
  throat.type = 'sawtooth';
  mouth.type = 'bandpass';
  mouth.Q.value = 3;
  for (let s = 0; s <= seconds; s += STEP) {
    level.gain.setValueAtTime(0.55 * curve(s), start + s);
    mouth.frequency.setValueAtTime(650 + 350 * Math.sin(s * 11), start + s);
    throat.frequency.setValueAtTime(130 + 18 * Math.sin(s * 5), start + s);
  }
  throat.connect(mouth).connect(level).connect(out);
  throat.start(start);
  throat.stop(start + seconds);
};

function makeHiss(ac: AudioContext, seconds: number) {
  const buffer = ac.createBuffer(1, Math.ceil(seconds * ac.sampleRate), ac.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const hiss = ac.createBufferSource();
  hiss.buffer = buffer;
  return hiss;
}

const playNoise: Play = (ac, out, start, seconds, curve) => {
  const hiss = makeHiss(ac, seconds);
  const hands = ac.createBiquadFilter();
  const level = ac.createGain();
  hands.type = 'bandpass';
  hands.frequency.value = 1500;
  hands.Q.value = 0.7;
  follow(level.gain, start, seconds, (s) => 0.8 * curve(s));
  hiss.connect(hands).connect(level).connect(out);
  hiss.start(start);
  hiss.stop(start + seconds);
};

/** The drum on every second beat, the cymbal on every beat. */
const playBeat: Play = (ac, out, start, seconds, curve) => {
  const band = ac.createGain();
  const hiss = makeHiss(ac, seconds);
  const metal = ac.createBiquadFilter();
  const cymbal = ac.createGain();
  follow(band.gain, start, seconds, curve);
  band.connect(out);
  metal.type = 'highpass';
  metal.frequency.value = 6000;
  cymbal.gain.value = 0;
  hiss.connect(metal).connect(cymbal).connect(band);
  hiss.start(start);
  hiss.stop(start + seconds);
  for (let i = 0; (i + 1) * BEAT <= seconds; i++) {
    const at = start + i * BEAT;
    cymbal.gain.setValueAtTime(0.3, at);
    cymbal.gain.exponentialRampToValueAtTime(0.005, at + 0.2);
    if (i % 2) continue;
    const skin = ac.createOscillator();
    const hit = ac.createGain();
    skin.frequency.setValueAtTime(140, at);
    skin.frequency.exponentialRampToValueAtTime(70, at + 0.08);
    hit.gain.setValueAtTime(0.7, at);
    hit.gain.exponentialRampToValueAtTime(0.005, at + 0.24);
    skin.connect(hit).connect(band);
    skin.start(at);
    skin.stop(at + BEAT);
  }
};

/** Around 90 Hz, the lowest wave of the picture. Real rumble is often lower, but small speakers do not play it. */
const playRumble: Play = (ac, out, start, seconds, curve) => {
  const hiss = makeHiss(ac, seconds);
  const low = ac.createBiquadFilter();
  const level = ac.createGain();
  low.type = 'bandpass';
  low.frequency.value = 90;
  low.Q.value = 4;
  follow(level.gain, start, seconds, (s) => 3.5 * curve(s));
  hiss.connect(low).connect(level).connect(out);
  hiss.start(start);
  hiss.stop(start + seconds);
};

/** Level 1 just reaches the limit of `clip`. */
const playChord: Play = (ac, out, start, seconds, curve) => {
  const band = ac.createGain();
  follow(band.gain, start, seconds, (s) => curve(s) / 2);
  band.connect(out);
  for (const hz of [220, 330]) {
    const note = ac.createOscillator();
    note.frequency.value = hz;
    note.connect(band);
    note.start(start);
    note.stop(start + seconds);
  }
};

const playWind: Play = (ac, out, start, seconds, curve) => {
  const hiss = makeHiss(ac, seconds);
  const trees = ac.createBiquadFilter();
  const level = ac.createGain();
  trees.type = 'bandpass';
  trees.frequency.value = 500;
  trees.Q.value = 0.7;
  follow(level.gain, start, seconds, (s) => 1.3 * curve(s));
  hiss.connect(trees).connect(level).connect(out);
  hiss.start(start);
  hiss.stop(start + seconds);
};

/** At level 1 it is heard about twice as strong (6 dB) as the voice at level 0.9. */
const playEss: Play = (ac, out, start, seconds, curve) => {
  const hiss = makeHiss(ac, seconds);
  const teeth = ac.createBiquadFilter();
  const level = ac.createGain();
  teeth.type = 'bandpass';
  teeth.frequency.value = 6500;
  teeth.Q.value = 1.5;
  follow(level.gain, start, seconds, (s) => 0.333 * curve(s));
  hiss.connect(teeth).connect(level).connect(out);
  hiss.start(start);
  hiss.stop(start + seconds);
};

const playBirds: Play = (ac, out, start, seconds, curve) => {
  const whistle = ac.createOscillator();
  const trill = ac.createOscillator();
  const depth = ac.createGain();
  const level = ac.createGain();
  whistle.frequency.value = 3300;
  trill.frequency.value = 14;
  depth.gain.value = 600; // Hz up and down
  trill.connect(depth).connect(whistle.frequency);
  follow(level.gain, start, seconds, (s) => 0.4 * curve(s));
  whistle.connect(level).connect(out);
  for (const wave of [whistle, trill]) {
    wave.start(start);
    wave.stop(start + seconds);
  }
};

const playTone = (ac: AudioContext, out: AudioNode, start: number, seconds: number, curve: Curve, pitch: (second: number) => number) => {
  const note = ac.createOscillator();
  const level = ac.createGain();
  note.type = 'triangle';
  follow(note.frequency, start, seconds, pitch);
  follow(level.gain, start, seconds, (s) => 0.6 * curve(s));
  note.connect(level).connect(out);
  note.start(start);
  note.stop(start + seconds);
};

/** Returns the output, so that it can be faded. */
function schedule(ac: AudioContext, start: number, { music, song, voice, noise, beat, rumble, chord, wind, ess, birds, tone, pitch = () => 440, lowpass, highpass, tilt, clip, echo, pan }: SoundParts, seconds: number) {
  const out = ac.createGain();
  out.gain.value = LEVEL;
  out.connect(ac.destination);
  // Its own node, so that the end never gets in the way of a fade that a stop starts on the output.
  const end = ac.createGain();
  end.gain.setValueAtTime(1, start + seconds - FADE);
  end.gain.linearRampToValueAtTime(0, start + seconds);
  end.connect(out);
  let into: AudioNode = end;
  if (pan) {
    const place = ac.createStereoPanner();
    follow(place.pan, start, seconds, pan);
    place.connect(into);
    into = place;
  }
  // The low-pass filter runs twice, so that a part is clearly there or clearly gone.
  for (const [type, hz] of [['lowpass', lowpass], ['lowpass', lowpass], ['highpass', highpass]] as const) {
    if (!hz) continue;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.Q.value = -3; // dB: no bump before the slope
    follow(filter.frequency, start, seconds, hz);
    filter.connect(into);
    into = filter;
  }
  if (tilt) {
    for (const [type, hz, way] of [['lowshelf', 300, -1], ['highshelf', 3200, 1]] as const) {
      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = hz;
      follow(filter.gain, start, seconds, (s) => way * tilt(s));
      filter.connect(into);
      into = filter;
    }
  }
  if (clip !== undefined) {
    const push = ac.createGain(), limit = ac.createWaveShaper(), after = ac.createGain();
    push.gain.value = 10 ** (clip / 20);
    limit.curve = new Float32Array([-1, 0, 1]); // what is outside stays at the end of the curve
    after.gain.value = CLIPPED;
    push.connect(limit).connect(after).connect(into);
    into = push;
  }
  if (echo) {
    const first = ac.createGain();
    first.connect(into);
    for (let i = 1; i <= echo.copies; i++) {
      const later = ac.createDelay(i * echo.wait), quieter = ac.createGain();
      later.delayTime.value = i * echo.wait;
      quieter.gain.value = 0.5 ** i;
      first.connect(later).connect(quieter).connect(into);
    }
    into = first;
  }
  if (music) playMusic(ac, into, start, seconds, music);
  if (song) playSong(ac, into, start, seconds, song);
  if (voice) playVoice(ac, into, start, seconds, voice);
  if (noise) playNoise(ac, into, start, seconds, noise);
  if (beat) playBeat(ac, into, start, seconds, beat);
  if (rumble) playRumble(ac, into, start, seconds, rumble);
  if (chord) playChord(ac, into, start, seconds, chord);
  if (wind) playWind(ac, into, start, seconds, wind);
  if (ess) playEss(ac, into, start, seconds, ess);
  if (birds) playBirds(ac, into, start, seconds, birds);
  if (tone) playTone(ac, into, start, seconds, tone, pitch);
  return out;
}

/** Call play only from a click: browsers block sound that starts by itself. */
export function soundPlayer() {
  let current: { ac: AudioContext; out: GainNode } | undefined;
  const fading = new Map<AudioContext, number>(); // context to the timer that closes it
  const close = (ac: AudioContext) => {
    clearTimeout(fading.get(ac));
    fading.delete(ac);
    ac.close();
  };
  const fade = () => {
    if (!current) return;
    const { ac, out } = current;
    current = undefined;
    out.gain.setValueAtTime(LEVEL, ac.currentTime);
    out.gain.linearRampToValueAtTime(0, ac.currentTime + FADE);
    fading.set(ac, window.setTimeout(() => close(ac), FADE * 1000 + 20)); // the speaker runs a little behind the clock
  };
  return {
    /** Fades out and closes. A fade that already runs is cut only when the page is hidden, where timers run late. */
    stop() {
      if (document.hidden) for (const ac of [...fading.keys()]) close(ac);
      fade();
    },
    /** Returns how many ms the figure should wait so that picture and sound start together. */
    play(parts: SoundParts, seconds = 4) {
      fade(); // not stop: a sound that is already fading keeps its fade
      const ac = new AudioContext();
      current = { ac, out: schedule(ac, ac.currentTime + 0.05, parts, seconds) };
      return 50;
    },
  };
}
