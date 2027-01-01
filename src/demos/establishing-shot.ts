import { glide, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import { outline } from './lib/shapes';
import type { DemoMeta, DemoModule } from './lib/types';
import { house, mountain, panes, view, waiting, zoom, type Camera } from './lib/video';

export const CUT = 1.6; // seconds until shot two
const LINK = { from: 0.9, seconds: 0.6 }; // the lines from the house to the room
const HOUSE = { x: 10, w: 80, h: 90 }; // its left wall, in the scene

export const meta: DemoMeta = {
  alt: 'Two pictures. Shot 1, marked, is a small house in a wide desert. Lines go from the house to shot 2: the coyote in a room with the same window.',
  replay: 'Replay',
  toggle: 'Establishing shot',
};

interface Shot { name: string; inside: boolean; camera: Camera }

const ROOM: Shot = { name: 'the room', inside: true, camera: { x: 0, y: -46, wide: 178 } };

/** The two shots of the scene. Without the effect, both are inside. */
export const shotsOf = (on: boolean): [Shot, Shot] =>
  on
    ? [{ name: 'the house', inside: false, camera: { x: 0, y: -62, wide: 330 } }, ROOM]
    : [{ ...ROOM, name: 'a room' }, { name: 'closer', inside: true, camera: { x: 4, y: -30, wide: 88 } }];

export const establishingText = (on: boolean) =>
  on
    ? 'First you see a house in the desert. So you know where the next shot is: in a room of that house.'
    : 'Without it, the scene starts in a room. It could be anywhere, and the next shot does not help.';

function outside(pen: Pen) {
  const { line } = pen;
  line([[-300, 0], [300, 0]], INK);
  mountain(pen, { x: -150, y: -74, w: 120, h: 80 });
  line([[-30, -5.2], [-25.7, 0]], INK); // its right slope, down to the ground
  for (const [x, y] of [[-120, 22], [-66, 38], [-8, 18], [52, 34]] as const) line([[x, y], [x + 18, y]], INK, 1.6);
  house(pen, HOUSE.x, true);
}

function inside(pen: Pen) {
  const { line, hero } = pen;
  line([[-80, 0], [-80, -98], [80, -98], [80, 0], [-80, 0]], INK);
  panes(pen, { x: -66, y: -82, w: 34, h: 34 });
  line([[36, 0], [36, -22]], INK);
  line([[66, 0], [66, -22]], INK);
  line([[30, -22], [72, -22]], INK);
  hero(-2, 0, 0, 0, true, INK);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => CUT + 1,
    rest: () => CUT + 1,
    say: (_, on) => establishingText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, text = 10 + size * px, gap = small ? 26 : 36;
      const w = (W - 24 - gap) / 2, h = w / 1.35, top = (H - h) / 2;
      shotsOf(on).forEach(({ name, inside: room, camera }, i) => {
        const at = { x: 12 + i * (w + gap), y: top, w, h };
        if (i && u < CUT) waiting(pen, at);
        else view(pen, at, camera, room ? inside : outside);
        label(`shot ${i + 1}`, at.x + w / 2, top - 12, { size, align: 'center' });
        if (!i || u >= CUT) label(name, at.x + w / 2, top + h + text, { size, align: 'center' });
        if (i || room) return;
        outline(pen, at, SUN, 4);
        const k = zoom(at, camera), grow = glide(u, LINK.from, LINK.seconds);
        const x = at.x + w / 2 + (HOUSE.x + HOUSE.w - camera.x) * k, y = (up: number) => top + h / 2 + (-up - camera.y) * k;
        for (const [from, to] of [[y(54), top], [y(0), top + h]] as const) {
          if (grow) line([[x, from], [mix(x, at.x + w + gap - 5, grow), mix(from, to, grow)]], SUN, 3);
        }
      });
    },
  });
