import { arrow } from './lib/arrow';
import { drawTable, rowBox, type TableAt } from './lib/programming';
import { box, markedBox, type Box } from './lib/shapes';
import { clamp, glide, GREY, INK, mix, SUN, timeline } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

/** The table before the migration. */
export const COLUMNS = ['name', 'city'];
export const ROWS = [['Ana', 'Oslo'], ['Ben', 'Rome'], ['Eva', 'Lima']];
const STEPS = ['add city', 'add phone']; // the saved steps; the second is the migration of the figure
const WAIT = 0.6, RUN = 0.5, OPEN = 0.7, AFTER = 0.9; // seconds: the table as it was, the arrow, the new column opens, how long the end is shown

export const meta: DemoMeta = {
  alt: 'Two saved steps beside a table with names and cities. Step 2 adds an empty phone column, and the names and cities stay the same.',
  toggle: 'Migration',
  replay: 'Replay',
};

/** The table at the end: with the migration it has one more column, empty in every row. */
export const table = (on: boolean) => (on ? { columns: [...COLUMNS, 'phone'], rows: ROWS.map((row) => [...row, '']) } : { columns: COLUMNS, rows: ROWS });

export const migrationText = (on: boolean) => (on
  ? 'Step 2 adds an empty phone column. All names and cities stay. Shown slower than real life.'
  : 'Without it, the table has no phone column, so the app has no place to save a phone number.');

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => WAIT + RUN + OPEN + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => migrationText(on),
    draw(pen, u, _, on) {
      const { W, px, small, line, label } = pen, side = small ? 14 : 28, y = small ? 66 : 86, high = small ? 46 : 54;
      const widths = small ? [78, 78, 90] : [104, 104, 120], phone = widths[2]!, left = W - side - widths.reduce((sum, w) => sum + w, 0);
      const opened = on ? glide(u, WAIT + RUN, OPEN) : 0, whole = opened === 1;
      const { columns, rows } = table(opened > 0), at: TableAt = { x: left, y, high, columns: [widths[0]!, widths[1]!, ...(opened ? [phone * opened] : [])] };
      const tall = high * (ROWS.length + 1), space = 16, card: Box = { x: side, y, w: small ? 132 : 160, h: (tall - space) / 2 };
      const under = y + tall + 26 * px, size = small ? 13 : 15;

      label('saved steps', side, y - 8 * px, { size: fitted(pen, 'saved steps', 15, card.w + 20) });
      STEPS.slice(0, on ? 2 : 1).forEach((text, i) => {
        const step = { ...card, y: y + i * (card.h + space) }, middle = step.y + step.h / 2;
        if (i) markedBox(pen, step, 4); else box(pen, step, '#fff', INK);
        label(`step ${i + 1}`, step.x + 12, middle - 4 * px, { size });
        label(text, step.x + 12, middle + 15 * px, { size });
        const part = clamp((u - WAIT) / RUN);
        if (i && part > 0.2) arrow(pen, [[step.x + step.w + 5, middle], [mix(step.x + step.w, left - 8, part), middle]], SUN, { width: 4, head: 14 });
      });
      drawTable(pen, at, 'customers', whole || !opened ? columns : COLUMNS, rows, opened ? 2 : undefined);
      if (whole) label('same names and cities', left, under, { size });
      if (on) return;
      const { x, w } = rowBox(at, 0), start = x + w + 8, end = W - side;
      line([[start, y], [end, y], [end, y + tall], [start, y + tall], [start, y]], GREY, 2, [6, 6]);
      label('no phone column', end, under, { size, align: 'right' });
    },
  });
};
