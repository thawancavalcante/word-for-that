import { soundPlayer } from './lib/audio';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import { soundBar } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 4; // the whole figure, left to right
const VOICE_START = 1.1;
const VOICE_END = 2.7;

export const meta: DemoMeta = {
  alt: 'Two rows of sound bars, voice above music. The music bars get shorter while the voice speaks.',
  replay: 'Play with sound',
};

/** Volume of the music at second s: 1 is full. */
export function musicGain(s: number, dB: number, on: boolean) {
  if (!on || s < VOICE_START) return 1;
  const low = 10 ** (-dB / 20);
  if (s < VOICE_START + 0.1) return mix(1, low, (s - VOICE_START) / 0.1);
  if (s < VOICE_END) return low;
  return mix(low, 1, clamp((s - VOICE_END) / 0.5));
}

/** True from the moment the music starts to drop until it is back at full level. */
export const ducked = (s: number, dB: number, on: boolean) => musicGain(s, dB, on) < 1;

/** Volume of the voice at second s, 0 to 1. */
export function voiceLevel(s: number) {
  return s < VOICE_START || s > VOICE_END ? 0 : 0.25 + 0.75 * Math.abs(Math.sin(s * 9.3) * Math.cos(s * 3.1 + 1));
}

/** Height of the music bars before ducking. Only for the picture. */
const beat = (s: number) => 0.55 + 0.45 * Math.abs(Math.sin(s * 6.3) * Math.sin(s * 2.2 + 0.6));

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => 2,
    say: (dB, on) => (on ? `The music drops ${dB} dB while the voice speaks.` : 'Without it, the music stays loud and covers the voice.'),
    start: (dB, on, byClick) => (byClick ? sound.play({ music: (s) => musicGain(s, dB, on), voice: voiceLevel }, SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, value, on, moving) {
      const { W, H, small, line, label } = pen;
      const step = small ? 11 : 12;
      const bars = (y: number, height: number, level: (s: number) => number, color: (s: number) => string) => {
        for (let x = 20; x < W - 20; x += step) {
          const s = (x / W) * SECONDS;
          soundBar(pen, x, y, step * 0.55, level(s) * height, color(s), !moving || s <= u);
        }
      };
      const voice = H * 0.27, music = H * 0.7, now = (u / SECONDS) * W;
      const moment = (y: number, height: number) => moving && line([[now, y - height / 2], [now, y + height / 2]], INK, 2);
      label('voice', 20, voice - H * 0.17);
      bars(voice, H * 0.22, voiceLevel, () => INK);
      moment(voice, H * 0.22);
      label('music', 20, music - H * 0.19);
      bars(music, H * 0.3, (s) => beat(s) * musicGain(s, value, on), (s) => (ducked(s, value, on) ? SUN : INK));
      moment(music, H * 0.3);
    },
  });
};
