import { soundPlayer, type SoundParts } from './lib/audio';
import { dot, type Box } from './lib/shapes';
import { glide, INK, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { desert, soundBars, tune, view, waiting } from './lib/video';

export const SECONDS = 4; // the whole figure, left to right
export const CUT = 2;
const FADE = { from: 1, seconds: 2 }; // without the effect, the slow change
const QUIET = 0.25, LOUD = 0.7; // levels for the player

export const meta: DemoMeta = {
  alt: 'Two pictures above one row of sound. In the first, the coyote is small and still in an empty desert, and the sound is almost flat. Right after the cut, the coyote runs from a huge rolling rock and the sound is as tall as it can be.',
  replay: 'Play with sound',
  toggle: 'Smash cut',
};

/** How much of the loud shot is seen and heard at second s, from 0 to 1. The player adds up its steps, so the cut can come out a hair early. */
export const share = (s: number, on: boolean) => (on ? (s >= CUT - 1e-6 ? 1 : 0) : glide(s, FADE.from, FADE.seconds));

/** All that is heard: a soft tune, and then the noise of the rock. */
export const smashSound = (on: boolean): Required<Pick<SoundParts, 'music' | 'noise'>> => ({
  music: (s) => QUIET * tune(s) * (1 - share(s, on)),
  noise: (s) => LOUD * (0.75 + 0.25 * Math.abs(Math.sin(s * 9))) * share(s, on),
});

/** How loud the figure is at second s, from 0 to 1. A tune at full level is about half as loud as the noise. */
export function loudness(s: number, on: boolean) {
  const { music, noise } = smashSound(on);
  return (music(s) * 0.5 + noise(s)) / LOUD;
}

const smashText = (on: boolean) =>
  on
    ? 'One moment it is calm and quiet. The next, a huge rock roars after the coyote. Nothing warns you, so it surprises you.'
    : 'Without it, the calm shot slowly turns into the loud one. You see it coming, so it does not surprise you.';

/** The loud shot: he runs from a huge rock. One unit is one unit of the coyote. */
function chase(pen: Pen, s: number) {
  const { c, line, hero } = pen, rock = { x: -56, y: -64, r: 64 };
  line([[-300, 0], [300, 0]], INK);
  dot(pen, rock.x, rock.y, rock.r, '#3a3a3a');
  c.save();
  c.translate(rock.x, rock.y);
  c.rotate(s * 5);
  for (const crack of [[[-50, -8], [-22, 4], [-14, 28]], [[8, -52], [16, -24], [44, -16]], [[10, 46], [22, 20], [50, 20]], [[-34, -36], [-14, -24]]] as [number, number][][]) line(crack, '#cfcfcf', 2);
  c.restore();
  for (const [x, y, r] of [[6, -5, 4], [14, -22, 3], [18, -6, 2.5]] as const) dot(pen, x, y - 4 * Math.abs(Math.sin(s * 14 + x)), r, '#3a3a3a');
  for (const [x, y] of [[16, -70], [44, -84], [50, -62]] as const) line([[x, y], [x + 22, y]], INK, 2);
  hero(48, 0, 100, 0, true, INK, s - SECONDS + 0.06); // the last picture has a long step
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => smashText(on),
    start: (_, on, byClick) => (byClick ? sound.play(smashSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { c, W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, gap = small ? 18 : 24, h = W * 0.29, high = small ? 104 : 118;
      const top = (H - h - 22 - high - 10 - size * px) / 2, x = (s: number) => 12 + (s / SECONDS) * (W - 24);

      const calm = (at: Box) => view(pen, at, { x: 30, y: -46, wide: (at.w / at.h) * 200 }, desert);
      const loud = (at: Box, s: number) => view(pen, at, { x: 25, y: -44, wide: (at.w / at.h) * 104 }, (p) => chase(p, s));
      const parts = on ? 2 : 3, w = (W - 24 - (parts - 1) * gap) / parts;
      for (let i = 0; i < parts; i++) {
        const at = { x: 12 + i * (w + gap), y: top, w, h }, from = (i * SECONDS) / parts;
        if (u < from) { waiting(pen, at); continue; }
        if (i < parts - 1) calm(at);
        if (!i) continue;
        c.globalAlpha = i === parts - 1 ? 1 : share(Math.min(u, CUT), false); // the picture between the two is half of each
        loud(at, u);
        c.globalAlpha = 1;
      }

      const y = top + h + 22 + high / 2, base = y + high / 2 + 10 + size * px;
      const free = on ? 0.05 : 0; // room for the line of the cut
      for (const [from, to] of [[0, CUT - free], [CUT + free, SECONDS]] as const) {
        soundBars(pen, { from, to, x, y, height: high, played: moving ? u : SECONDS }, (s) => loudness(s, on));
      }
      if (moving) line([[x(u), y - high / 2 - 4], [x(u), y + high / 2 + 4]], INK, 2);
      label('quiet', x(SECONDS / parts / 2), base, { size, align: 'center' });
      label('loud', x(SECONDS - SECONDS / parts / 2), base, { size, align: 'center' });
      if (!on) return label('slowly louder', x(CUT), base, { size, align: 'center' });
      line([[x(CUT), top], [x(CUT), y + high / 2 + 4]], SUN, 5);
      label('cut', x(CUT), base, { size, align: 'center' });
    },
  });
};
