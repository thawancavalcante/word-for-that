import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { soundPlayer, type SoundParts } from './lib/audio';
import { INK, mix, SUN, timeline } from './lib/shared';
import { soundRow, timeX } from './lib/sound';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 2.8; // the whole figure, left to right, for every value
export const START = 0.15; // the coyote shouts
export const SHOUT = 0.1; // seconds: as short as the shortest wait that people hear as an echo
export const COPIES = 3; // each half as loud as the one before
const BAR = 0.025; // seconds from one bar to the next

export const meta: DemoMeta = {
  alt: 'The coyote shouts at a far rock wall. Below, a group of tall sound bars for the shout, then three groups of bars, each lower than the one before, with silence between them.',
  replay: 'Play with sound',
};

/** Level of the shout alone. */
export const shout = (s: number) => (s >= START && s < START + SHOUT ? 0.6 + 0.4 * Math.sin(((s - START) / SHOUT) * Math.PI) : 0);

/** The loudest copy at second s, when each comes `wait` ms after the one before. */
export const copyLevel = (s: number, wait: number, on: boolean) =>
  (on ? Math.max(...Array.from({ length: COPIES }, (_, i) => shout(s - ((i + 1) * wait) / 1000) * 0.5 ** (i + 1))) : 0);

export const echoSound = (wait: number, on: boolean): SoundParts => ({ voice: shout, ...(on && { echo: { wait: wait / 1000, copies: COPIES } }) });

export function echoText(wait: number, on: boolean) {
  if (!on) return 'Without it, you hear the shout once, and then nothing, as if there were no wall far away.';
  const text = `The shout comes back every ${pageValue(wait, { unit: 'ms' })}, quieter each time.`;
  if (wait <= 100) return `${text} That is so soon that you hear one long sound, not copies.`;
  return wait < 700 ? `${text} You hear each copy on its own.` : `${text} In a talk, the copies would land on the next words.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: echoText,
    start: (wait, on, byClick) => (byClick ? sound.play(echoSound(wait, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, wait, on, moving) {
      const { c, W, px, small, line, label, ground, hero } = pen;
      const y = small ? 142 : 184, scale = small ? 1.1 : 1.35, mouth = y - 27 * scale;
      const from = 60 + 34 * scale, wall = mix(from + 70, W - 34, (wait - 50) / 750);
      ground(y);
      hero(60, y, 0, 0, true, INK, 0, scale);
      if (on) line([[wall + 16, y], [wall + 5, y * 0.72], [wall + 11, y * 0.5], [wall, y * 0.3], [wall + 8, 14], [W, 14]], INK, 2.5);
      arrow(pen, [[from, mouth - 9], [on ? wall - 4 : W - 34, mouth - 9]], INK, { head: 10 });
      if (on) arrow(pen, [[wall - 4, mouth + 12], [from, mouth + 12]], SUN, { width: 3, head: 10 });

      const trip = (u - START) / (wait / 1000), back = trip % 1; // one trip: to the wall and back
      if (moving && trip > 0 && trip < (on ? COPIES : 0.5)) { // the sound on its way
        const there = back < 0.5, x = mix(from, on ? wall - 6 : W - 34, there ? back * 2 : 2 - back * 2);
        const r = 26 * 0.75 ** Math.floor(trip + 0.5), turn = there ? 0 : Math.PI;
        c.strokeStyle = trip < 0.5 ? INK : SUN;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(x - (there ? r : -r), mouth, r, turn - 0.8, turn + 0.8);
        c.stroke();
      }

      const row = small ? 224 : 282, height = small ? 80 : 104, x0 = timeX(W, SECONDS, START), x1 = timeX(W, SECONDS, START + wait / 1000);
      label('shout', x0, row - height / 2 - 8);
      soundRow(pen, SECONDS, moving ? u : undefined, {
        y: row, height, step: timeX(W, SECONDS, BAR) - timeX(W, SECONDS, 0),
        level: (s) => Math.max(shout(s), copyLevel(s, wait, on)),
        color: (s) => (copyLevel(s, wait, on) > shout(s) ? SUN : INK),
      });
      if (!on) return;
      const low = row + height / 2 + 13;
      measure(pen, x0, x1, low);
      label(`echo ${pageValue(wait, { unit: 'ms' })}`, x0, low + 10 + 11 * px);
    },
  });
};

