import { arrow } from './lib/arrow';
import { cross } from './lib/programming';
import { box, markedBox } from './lib/shapes';
import { clamp, INK, mix, timeline, type Pen } from './lib/shared';
import { mountain } from './lib/video';
import type { DemoMeta, DemoModule } from './lib/types';

/** Whose photos the coyote tries to see, from top to bottom. */
export const PHOTOS = ['coyote', 'Mia'] as const;
const WALK = 1, PAUSE = 0.3, AFTER = 0.8; // seconds: one arrow from the coyote to a photo, the time between the two, how long the end is shown

export const meta: DemoMeta = {
  alt: 'The coyote wants to see two photos. The first gate, the login, asks who the coyote is. The second gate, authorization, lets it see its own photo and stops it before Mia’s photo.',
  toggle: 'Authorization',
  replay: 'Replay',
};

/** Whether the coyote, who has logged in, gets to see the photo of this owner. */
export const opens = (owner: (typeof PHOTOS)[number], on: boolean) => !on || owner === 'coyote';

export const authorizationText = (on: boolean) => (on
  ? 'The login knows who the coyote is. Authorization lets it see its own photo, but not Mia’s.'
  : 'Without it, the login is the only check, so the coyote can see Mia’s photo too.');

/** A wall with an opening for each way that is free, its question above and its name below. */
function gate(pen: Pen, x: number, top: number, bottom: number, free: number[], question: [string, string], name: string, marked: boolean) {
  const { px, small, label } = pen, half = small ? 13 : 14, w = small ? 18 : 22, size = small ? 13 : 15;
  const ends = [top, ...free.flatMap((y) => [y - half, y + half]), bottom];
  for (let i = 0; i < ends.length; i += 2) {
    const wall = { x: x - w / 2, y: ends[i]!, w, h: ends[i + 1]! - ends[i]! };
    if (marked) markedBox(pen, wall, 4); else box(pen, wall, '#fff', INK);
  }
  question.forEach((text, i) => label(text, x, top - (28 - i * 18) * px, { size, align: 'center' }));
  label(name, x, bottom + 23 * px, { size, align: 'center' });
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => 2 * WALK + PAUSE + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => authorizationText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label, hero } = pen, side = small ? 14 : 28;
      const top = H * 0.23, bottom = H * 0.79, ways = [H * 0.36, H * 0.64], login = W * 0.31, second = W * 0.56;
      const w = small ? 96 : 136, h = small ? 52 : 70, x = W - side - w - (small ? 8 : 0), start = small ? 84 : 116;

      hero(small ? 42 : 62, H * 0.5 + (small ? 35 : 44), 0, 0, true, INK, 0, small ? 1.5 : 1.9);
      gate(pen, login, top, bottom, ways, ['who', 'are you?'], 'login', false);
      if (on) gate(pen, second, top, bottom, ways.filter((_, i) => opens(PHOTOS[i]!, on)), ['may you', 'see it?'], 'authorization', true);
      PHOTOS.forEach((owner, i) => {
        const y = ways[i]!, free = opens(owner, on), foot = y + h / 2;
        box(pen, { x, y: y - h / 2, w, h }, '#fff', INK);
        mountain(pen, { x, y: y - h / 2, w, h });
        label(i ? 'Mia’s photo' : 'own photo', x + w / 2, foot + 18 * px, { size: 13, align: 'center' });
        const stop = second - (small ? 46 : 58), part = clamp((u - i * (WALK + PAUSE)) / WALK), tip = Math.min(mix(start, x - 8, part), free ? Infinity : stop);
        if (tip > start + 12) arrow(pen, [[start, y], [tip, y]], INK, { width: 2.4, head: 10 });
        if (!free && tip === stop) cross(pen, second - (small ? 25 : 31), y, small ? 9 : 11, 4);
      });
    },
  });
};
