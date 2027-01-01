import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { cross } from './lib/programming';
import { box, markedBox, type Box } from './lib/shapes';
import { INK, LIGHT_GREY, timeline, type Pen } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const BEFORE = { Ana: 500, Ben: 200 };
export const MOVED = 100;
const FIRST = 0.5, ERROR = 1.5, END = 2.1, LONG = 3; // seconds: step 1 works, step 2 fails, the result, the end

export const meta: DemoMeta = {
  alt: 'Ana sends $100 to Ben in two steps. Step 1 takes it from Ana, and step 2 fails. One frame holds both steps, so step 1 is undone too, and both have the same money as before.',
  toggle: 'Transaction',
  replay: 'Replay',
};

const money = (n: number) => `$${pageValue(n, { unit: 'none' })}`;
const total = ({ Ana, Ben }: typeof BEFORE) => Ana + Ben;

/** The money after step 1 worked and step 2 failed. In a transaction, no step counts then. */
export const after = (on: boolean) => (on ? BEFORE : { ...BEFORE, Ana: BEFORE.Ana - MOVED });

export const transactionText = (on: boolean) => `${on
  ? `Step 2 fails, so step 1 does not count either. Nobody loses money: together they still have ${money(total(after(true)))}.`
  : `Without it, step 1 counts although step 2 fails. Ana paid ${money(MOVED)}, but Ben did not get it.`} Shown slower than real life.`;

/** A box with one or two lines of text in the middle. */
function card(pen: Pen, at: Box, lines: string[], fill = '#fff') {
  const size = pen.small ? 14 : 16, step = size * pen.px * 1.3;
  box(pen, at, fill, INK);
  lines.forEach((text, i) => pen.label(text, at.x + at.w / 2, at.y + at.h / 2 + size * pen.px * 0.35 + (i - (lines.length - 1) / 2) * step,
    { size: fitted(pen, text, size, at.w - 10), align: 'center' }));
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LONG,
    rest: () => LONG,
    say: (_, on) => transactionText(on),
    draw(pen, u, _, on) {
      const { W, px, small, label } = pen, side = small ? 14 : 28, wide = small ? 88 : 124, high = small ? 82 : 104;
      const top = small ? 62 : 72, gap = small ? 26 : 32, size = small ? 14 : 16;
      const before = small ? 30 : 46, behind = small ? 54 : 66; // the spaces beside the steps: the one behind them has the arrow or the cross
      const steps = { x: side + wide + before, w: W - 2 * (side + wide) - before - behind };
      const rows = [top, top + high + gap], words = top + 2 * high + gap + 26 * px, done = u >= END;
      const frame = { x: steps.x - 10, y: top - 10, w: steps.w + 20, h: 2 * high + gap + 20 };
      const from = frame.x + frame.w, to = W - side - wide, result = after(on);

      if (on) markedBox(pen, frame, 4);
      const head = (text: string, x: number, align: CanvasTextAlign, room: number) => label(text, x, top - 20, { size: fitted(pen, text, size, room), align });
      head('before', side, 'left', wide);
      head(on ? 'transaction' : 'two steps', steps.x + steps.w / 2, 'center', frame.w);
      head('after', W - side, 'right', wide);

      const states = [u < FIRST ? '' : on && done ? 'undone' : 'done', u < ERROR ? '' : 'error'];
      const signs = [`step 1: −${money(MOVED)}`, `step 2: +${money(MOVED)}`];
      (['Ana', 'Ben'] as const).forEach((name, i) => {
        const y = rows[i]!, middle = y + high / 2, known = on ? done : u >= [FIRST, END][i]!;
        card(pen, { x: side, y, w: wide, h: high }, [name, money(BEFORE[name])]);
        card(pen, { x: steps.x, y, w: steps.w, h: high }, [signs[i]!, states[i]!].filter(Boolean), states[i] === 'done' ? LIGHT_GREY : '#fff');
        card(pen, { x: to, y, w: wide, h: high }, known ? [name, money(result[name])] : [name]);
        if (!on && i === 0 && u >= FIRST) arrow(pen, [[steps.x + steps.w + 6, middle], [to - 6, middle]], INK, { width: 2.4, head: 10 });
        if (!on && i === 1 && u >= ERROR) cross(pen, (steps.x + steps.w + to) / 2, middle, 10, 4);
      });
      if (on && u >= ERROR) cross(pen, (from + to) / 2, top + high + gap / 2, 10, 4);
      label(`total ${money(total(BEFORE))}`, side, words, { size });
      if (done) label(`total ${money(total(result))}`, W - side, words, { size, align: 'right' });
    },
  });
