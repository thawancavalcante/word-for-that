import { soundPlayer, type SoundParts } from './lib/audio';
import { markedBox, outline } from './lib/shapes';
import { GREY, INK, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame, mountain, playhead, soundBars, talk, talker } from './lib/video';

export const SECONDS = 6; // the whole figure, left to right
export const CUT = 2.8; // two parts of the talk are joined here
const EXTRA = { from: 1.9, to: 4.4 }; // the extra shot
export const REST = 3.95; // the still: after the cut, clear of its name

export const meta: DemoMeta = {
  alt: 'A small screen above three tracks: B-roll, main shot and sound. The screen shows a mountain while the coyote goes on talking. The B-roll lies over a cut in the main shot.',
  replay: 'Play with sound',
  toggle: 'B-roll',
};

/** What is on the screen at second s. */
export const seen = (s: number, on: boolean) => (on && s >= EXTRA.from && s < EXTRA.to ? 'B-roll' : 'coyote');

/** Where he stands in the main shot. The two parts were filmed at different moments, so he is not in the same place. */
export const place = (s: number) => (s < CUT ? { side: -0.9, near: -0.4 } : { side: 0.9, near: 0.4 });

/** All that is heard, with and without the effect: his voice, from the first second to the last. */
export const bRollSound: SoundParts = { voice: talk };

const bRollText = (on: boolean) =>
  on
    ? 'You see the mountain that the coyote talks about, and the voice goes on. You never see the cut in the main shot.'
    : 'Without it, the cut shows: the picture skips, and the coyote is suddenly at another spot in the same picture.';

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => REST,
    say: (_, on) => bRollText(on),
    start: (_, _on, byClick) => (byClick ? sound.play(bRollSound, SECONDS) : 0),
    stop: sound.stop,
    draw(pen, now, _, on, moving) {
      const { W, px, small, line, label } = pen;
      const size = small ? 14 : 15, x0 = 20 + 54 * px, x = (s: number) => x0 + (s * (W - x0 - 12)) / SECONDS;
      const high = small ? 122 : 158, screen = { x: 12, y: 12, w: high * 1.6, h: high }, extra = seen(now, on) === 'B-roll';
      frame(pen, screen, () => {
        if (extra) return mountain(pen, screen, 2.4);
        if (!moving) talker(pen, screen, place(0), 0, GREY);
        talker(pen, screen, place(now), talk(now));
      });
      const beside = screen.x + screen.w + 16 * px, middle = 12 + high / 2;
      label(extra ? 'you see B-roll' : moving ? 'you see the coyote' : 'the picture skips', beside, middle - 8 * px, { size });
      label('you hear the coyote', beside, middle + 16 * px, { size });

      const tall = small ? 46 : 54, top = screen.y + high + 28;
      const row = (n: number) => ({ x: x0, y: top + n * (tall + 6), w: x(SECONDS) - x0, h: tall });
      const [over, main, voice] = [row(0), row(1), row(2)];
      const name = (text: string, { y }: typeof over) => label(text, 12, y + tall / 2 + 5 * px, { size });

      line([[over.x, over.y], [over.x + over.w, over.y], [over.x + over.w, over.y + tall], [over.x, over.y + tall], [over.x, over.y]], GREY, 1.6, [5, 6]);
      if (on) {
        const clip = { x: x(EXTRA.from), y: over.y, w: x(EXTRA.to) - x(EXTRA.from), h: tall };
        markedBox(pen, clip);
        mountain(pen, { x: clip.x + 9, y: clip.y + 8, w: (tall - 16) * 1.4, h: tall - 16 }, 1.8);
      }

      outline(pen, main);
      line([[x(CUT), main.y], [x(CUT), main.y + tall]], INK, 4);
      for (const s of [0.6, 5.4]) pen.hero(x(s), main.y + tall - 5, 0, 0, true, INK, 0, (tall - 12) / 46);
      label('cut', x(CUT) + 8, main.y + tall / 2 + 5 * px, { size });

      outline(pen, voice);
      soundBars(pen, { from: 0, to: SECONDS, x, y: voice.y + tall / 2, height: tall - 14, played: moving ? now : SECONDS }, talk);
      name('B-roll', over);
      name('main', main);
      name('sound', voice);
      playhead(pen, x(now), over.y - 10, voice.y + tall + 5);
    },
  });
};
