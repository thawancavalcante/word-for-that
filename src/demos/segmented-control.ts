import { arrow } from './lib/arrow';
import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { markedBox, outline, type Box } from './lib/shapes';
import { INK, timeline } from './lib/shared';
import { fitted, readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button } from './lib/ui';

/** The ways to go, with the minutes each one takes. */
export const WAYS = [['Walk', 40], ['Bike', 12], ['Car', 6]] as const;
export const CLICKS = [{ at: 1, way: 2 }, { at: 2.5, way: 1 }];
const END = 3.6;

export const meta: DemoMeta = {
  alt: 'Three buttons joined in one bar: Walk, Bike and Car. Only Bike is highlighted. Below, the coyote wants to go to a house, and it takes 12 minutes.',
  replay: 'Replay',
  toggle: 'Segmented control',
};

/** The way that is chosen at second u. */
export const chosenWay = (u: number) => CLICKS.findLast((c) => u >= c.at)?.way ?? 0;

/** Three buttons of the same size in the middle of `room`, `gap` apart. */
export const joined = (room: Box, w: number, h: number, gap: number): Box[] =>
  WAYS.map((_, i) => ({ x: room.x + (room.w - w * 3 - gap * 2) / 2 + i * (w + gap), y: room.y, w, h }));

export const segmentedText = (on: boolean) =>
  on
    ? 'Click Bike, and the highlight and the time change at once. Only one button is on.'
    : 'Without it, the buttons stand apart and none is marked. Is it 12 min by bike, or by car?';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => segmentedText(on),
    draw(pen, u, _, on) {
      const { H, px, line, label } = pen, page = appWindow(pen, H - 20), size = readable(px, 15, 24), unit = size * px;
      const wide = Math.max(...WAYS.map(([name]) => textWidth(pen, name, size))) + unit * 1.8, tall = unit * 2;
      const places = joined({ ...page, y: page.y + 18 }, wide, tall, on ? 0 : 18), first = places[0]!, low = first.y + tall;
      const click = CLICKS.find((c) => u >= c.at && u < c.at + 0.3);

      if (on) {
        outline(pen, { ...first, w: wide * 3 });
        for (const { x } of places.slice(1)) line([[x, first.y], [x, low]], INK);
        markedBox(pen, places[chosenWay(u)]!, 4);
        WAYS.forEach(([name], i) => label(name, places[i]!.x + wide / 2, first.y + tall / 2 + unit * 0.35, { size, align: 'center' }));
      } else WAYS.forEach(([name], i) => button(pen, name, size, places[i]!, click?.way === i));
      if (click) clickMark(pen, places[click.way]!);

      // The same trip for every button: the coyote, the way and the house.
      const ground = page.y + page.h - 26, big = Math.min(1.9, (ground - low - 50) / 52), left = page.x + 20 + big * 25;
      const side = big * 42, house = page.x + page.w - 20 - side, roof = ground - side * 0.8;
      line([[page.x + 12, ground], [page.x + page.w - 12, ground]], INK);
      pen.hero(left, ground, 0, 0, true, INK, 0, big);
      line([[house, ground], [house, roof], [house + side / 2, roof - side * 0.5], [house + side, roof], [house + side, ground]], INK);
      line([[house, roof], [house + side, roof]], INK);
      outline(pen, { x: house + side * 0.36, y: ground - side * 0.45, w: side * 0.28, h: side * 0.45 });
      const from = left + big * 26 + 12, to = house - 14, middle = (from + to) / 2, way = ground - unit * 1.5 - 8;
      arrow(pen, [[from, way], [to, way]], INK);
      label(`${WAYS[chosenWay(u)]![1]} min`, middle, way - unit * 0.6, { size: fitted(pen, '40 min', size * 1.7, to - from), align: 'center' });
      if (!on && chosenWay(u)) label('bike? car?', middle, ground - unit * 0.45, { size: fitted(pen, 'bike? car?', size, to - from), align: 'center' });

      const stops = CLICKS.map(({ at, way: i }) => ({ at: at - 0.1, ...pressPoint(places[i]!) }));
      if (!on) stops.push({ at: END - 0.1, x: page.x + page.w * 0.86, y: low + 14 });
      const tip = pointerAt(u, { x: page.x + page.w * 0.86, y: low + 14 }, stops);
      pointer(pen, tip.x, tip.y, places);
    },
  });
