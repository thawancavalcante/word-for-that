import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, dot, markedBox, type Box } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, mix, SUN, timeline, ZONE, type Pen } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize } from './lib/ui';

export const OPEN = 1; // seconds until the button is clicked
export const PICK = 2.4; // seconds until the biggest size is chosen
const END = 3;
const TIP = 14; // how far the panel is from its button
const PAD = 12;

export const meta: DemoMeta = {
  alt: 'A coyote on a page and a button that says Size. A click on the button opens a small panel attached to it, with three sizes. The biggest one is chosen, and the coyote grows on the page. Its old size stays beside it in gray.',
  replay: 'Replay',
  toggle: 'Popover',
};

/** Is the panel open, and how big is the coyote (0 to 1), at second u? */
export const state = (u: number) => ({ open: u >= OPEN, grown: glide(u, PICK, 0.35) });

/** The panel hangs from the button. Without the popover, it opens in the middle of the coyote. */
export function panelPlace(from: Box, hero: { x: number; ground: number; tall: number }, option: number, on: boolean): Box {
  const w = option * 3 + 16 + PAD * 2, h = option + PAD * 2;
  return on ? { x: from.x, y: from.y + from.h + TIP, w, h } : { x: hero.x - w / 2, y: hero.ground - hero.tall * 0.42 - h / 2, w, h };
}

const popoverText = (on: boolean) =>
  on
    ? 'The panel hangs from the button you clicked. The page stays bright, so you see the change.'
    : 'Without it, the choices open far from the button, on top of what you are changing.';

/** The point that ties the panel to its button. */
function tip({ c, line }: Pen, x: number, y: number) {
  c.beginPath();
  c.moveTo(x - 10, y + 2);
  c.lineTo(x, y - TIP + 3);
  c.lineTo(x + 10, y + 2);
  for (const fill of ['#fff', ZONE]) { c.fillStyle = fill; c.fill(); }
  line([[x - 10, y], [x, y - TIP + 3], [x + 10, y]], SUN, 2.2);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => popoverText(on),
    draw(pen, u, _, on) {
      const { H, px, small, line } = pen;
      const page = appWindow(pen, H - 20), size = readable(px, 16, 19), unit = size * px;
      const { open, grown } = state(u), ground = page.y + page.h - 26, big = small ? 2.4 : 3.4;
      const hero = { x: page.x + page.w * 0.73, ground, tall: 46 * big };
      line([[page.x + page.w * 0.36, ground], [page.x + page.w - 20, ground]], INK);
      if (on) { // the size before, to compare
        pen.c.globalAlpha = grown;
        pen.hero(hero.x - 45 * big, ground, 0, 0, true, GREY, 0, big * 0.55);
        pen.c.globalAlpha = 1;
      }
      pen.hero(hero.x, ground, 0, 0, true, INK, 0, mix(big * 0.55, big, grown));

      const from = { ...buttonSize(pen, 'Size', size), x: page.x + 20, y: page.y + 16 };
      button(pen, 'Size', size, from, open);
      if (open && u < OPEN + 0.25) clickMark(pen, from);

      const option = Math.max(unit * 1.9, 46), panel = panelPlace(from, hero, option, on);
      const choices = [0, 1, 2].map((i) => ({ x: panel.x + PAD + i * (option + 8), y: panel.y + PAD, w: option, h: option }));
      if (u >= OPEN + 0.25) {
        if (on) {
          markedBox(pen, panel);
          tip(pen, from.x + from.w / 2, panel.y);
        } else box(pen, panel, '#fff', INK);
        choices.forEach((at, i) => {
          box(pen, at, i === 2 && u >= PICK ? LIGHT_GREY : '#fff', INK, 2, 6);
          dot(pen, at.x + option / 2, at.y + option / 2, option * [0.09, 0.16, 0.25][i]!, INK);
        });
      }
      const at = pointerAt(u, { x: page.x + page.w * 0.45, y: page.y + page.h * 0.6 }, [{ at: OPEN - 0.1, ...pressPoint(from) }, { at: PICK - 0.1, ...pressPoint(choices[2]!) }]);
      pointer(pen, at.x, at.y, [from, ...(u >= OPEN + 0.25 ? choices : [])]);
    },
  });
