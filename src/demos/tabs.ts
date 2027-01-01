import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, dot, outline, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, SUN, timeline, ZONE, type Pen } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, greyLines } from './lib/ui';

export const CLICK = 1.1; // seconds until Reviews is clicked
const END = 2.2;
const NAMES = ['Photos', 'Details', 'Reviews'];

export const meta: DemoMeta = {
  alt: 'A page about a coyote in a small app window, with three labels: Photos, Details and Reviews. A click on Reviews changes the area under the labels from pictures to reviews. The top of the page stays the same.',
  replay: 'Replay',
  toggle: 'Tabs',
};

/** The label that is open at second u. */
export const chosen = (u: number) => (u < CLICK ? 0 : 2);

/** The labels side by side from x, each as wide as its text. */
export function labels(x: number, y: number, h: number, widths: number[], pad: number): Box[] {
  let left = x;
  return widths.map((w) => {
    const at = { x: left, y, w: w + pad, h };
    left += at.w + 6;
    return at;
  });
}

export const tabsText = (on: boolean) =>
  on
    ? 'You click Reviews, and only the yellow area changes. The rest of the page stays.'
    : 'Without it, all three parts share the same space, and each one gets too little of it.';

/** Pictures, lines of text, or people with what they wrote. */
function content(pen: Pen, i: number, { x, y, w, h }: Box) {
  if (i === 0) {
    const many = Math.max(1, Math.floor(w / 110)), wide = (w - (many - 1) * 12) / many;
    for (let j = 0; j < many; j++) box(pen, { x: x + j * (wide + 12), y, w: wide, h: Math.min(h, wide) }, LIGHT_GREY);
    return;
  }
  const step = i === 1 ? 22 : 34;
  for (let j = 0; j * step + step - 8 <= h; j++) {
    const part = [0.95, 0.7, 0.85, 0.6][j % 4]!, top = y + j * step;
    if (i === 1) greyLines(pen, { x, y: top, w, h: 10 }, [part]);
    else {
      dot(pen, x + 12, top + 12, 11, INK);
      greyLines(pen, { x: x + 34, y: top + 7, w: w - 34, h: 10 }, [part]);
    }
  }
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => tabsText(on),
    draw(pen, u, _, on) {
      const { c, H, px, small, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px), unit = size * px, x = page.x + 18, w = page.w - 36;

      // The top of the page, which stays: a picture and a title.
      const side = small ? 60 : 82, picture = { x, y: page.y + 14, w: side, h: side };
      outline(pen, picture);
      pen.hero(x + side / 2, picture.y + side - 8, 0, 0, true, INK, 0, side / 66);
      greyLines(pen, { x: x + side + 18, y: picture.y + 6, w: w - side - 18, h: side - 14 }, [0.5, 0.9, 0.75], 10);

      const tall = unit * 1.9, widths = NAMES.map((name) => textWidth(pen, name, size));
      const tabs = labels(x, picture.y + side + 14, tall, widths, unit * 1.2);
      const area = { x, y: tabs[0]!.y + tall, w, h: page.y + page.h - 16 - tabs[0]!.y - tall };
      const inside = { x: x + 16, y: area.y + 16, w: w - 32, h: area.h - 28 };
      const write = (i: number, middle: number) => label(NAMES[i]!, middle, area.y - tall / 2 + unit * 0.35 + 2, { size, align: 'center' });

      if (on) {
        const open = chosen(u), at = tabs[open]!, end = area.x + area.w, low = area.y + area.h;
        tabs.forEach((tab, i) => { if (i !== open) box(pen, { ...tab, y: tab.y + 5, h: tab.h - 5 }, LIGHT_GREY, INK, 2, [6, 6, 0, 0]); });
        // The open label and its area are one shape.
        const shape: [number, number][] = [[area.x, area.y], [at.x, area.y], [at.x, at.y], [at.x + at.w, at.y], [at.x + at.w, area.y], [end, area.y], [end, low], [area.x, low], [area.x, area.y]];
        c.beginPath();
        shape.forEach(([a, b]) => c.lineTo(a, b));
        for (const fill of ['#fff', ZONE]) { c.fillStyle = fill; c.fill(); }
        line(shape, SUN, 2.2);
        tabs.forEach((tab, i) => write(i, tab.x + tab.w / 2));
        c.globalAlpha = open ? clamp((u - CLICK) / 0.25) : 1;
        content(pen, open, inside);
        c.globalAlpha = 1;
        if (u >= CLICK && u < CLICK + 0.3) clickMark(pen, at);
      } else {
        const wide = w / 3;
        NAMES.forEach((_, i) => {
          write(i, x + wide * (i + 0.5));
          if (i) line([[x + wide * i, area.y - tall], [x + wide * i, area.y + area.h]], INK);
          content(pen, i, { ...inside, x: x + wide * i + 12, y: area.y + 4, w: wide - 24, h: area.h - 8 });
        });
      }
      const goal = on ? pressPoint(tabs[2]!) : { x: x + w - 40, y: area.y + area.h * 0.6 };
      const tip = pointerAt(u, { x: page.x + page.w * 0.4, y: page.y + page.h * 0.8 }, [{ at: CLICK - 0.1, ...goal }]);
      pointer(pen, tip.x, tip.y, on ? tabs : []);
    },
  });
