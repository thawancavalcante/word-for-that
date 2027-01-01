import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box } from './lib/shapes';
import { INK, SUN, thickness, timeline } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const RUN = 4; // seconds that the words move here; a real marquee never stops
const WORDS = ['WARM', 'BREAD', 'TODAY'];
export const PLACES = 4; // words side by side in the figure; the box is over the two in the middle

export const meta: DemoMeta = {
  alt: 'A box with room for two words: WARM BREAD. The word TODAY is pale on both sides of it, one going out and one coming in. A yellow arrow to the left shows how far the words move in one second.',
  replay: 'Replay',
  toggle: 'Marquee',
};

/** The word in a place. Place 0 is on the left of the box. The three words repeat without end; without the effect they are there only once. */
export const wordAt = (place: number, on: boolean) =>
  on || (place > 0 && place <= WORDS.length) ? WORDS[(((place - 1) % 3) + 3) % 3]! : '';

/** How far to the right of the still the words are, in CSS pixels. Every speed ends at 0, so no word is cut in the still. */
export const ahead = (u: number, speed: number, on: boolean) => (on ? speed * Math.max(0, RUN - u) : 0);

const marqueeText = (speed: number, on: boolean) =>
  on
    ? `The words slide ${pageValue(speed, { unit: 'none' })} pixels to the left each second. Here they stop after ${RUN} s. On a real page they run on without end.`
    : 'Without it, the words stand still. “TODAY” does not fit in the box, so nobody sees it.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => RUN,
    rest: () => RUN,
    say: marqueeText,
    draw(pen, u, speed, on) {
      const { c, W, small, label, px } = pen;
      const wide = W / PLACES, tall = small ? 84 : 112, top = small ? 104 : 124, middle = top + tall / 2;
      const size = fitted(pen, 'TODAY', 60, wide * 0.8), shift = ahead(u, speed, on) * px, first = Math.floor(-shift / wide);
      const words = () => {
        for (let place = first; place <= first + PLACES + 1; place++) label(wordAt(place, on), (place + 0.5) * wide + shift, middle + size * px * 0.35, { size, align: 'center' });
      };
      c.globalAlpha = 0.35; // outside the box nobody sees them
      words();
      c.globalAlpha = 1;
      const window = { x: wide, y: top, w: wide * 2, h: tall };
      box(pen, window, '#fff', INK, 5, 6);
      c.save();
      c.beginPath();
      c.rect(window.x + 5, top, window.w - 10, tall);
      c.clip();
      words();
      c.restore();

      if (on) label('goes out', wide / 2, top - 14, { align: 'center' });
      label(on ? 'comes in' : 'not seen', W - wide / 2, top - 14, { align: 'center' });
      if (!on) return;
      const long = speed * px, y = top + tall + 44;
      arrow(pen, [[(W + long) / 2, y], [(W - long) / 2, y]], SUN, { width: 5 });
      label('in 1 second', W / 2, y + thickness(px, 20) + 10 + 11 * px, { align: 'center' });
    },
  });
