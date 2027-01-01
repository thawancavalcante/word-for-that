import { arrow } from './lib/arrow';
import { box, markedBox, outline, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, mix, SUN, timeline } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

/** The table: a name and a city in each row, in the order in which they were added. */
export const DATA = [['Leo', 'Lima'], ['Tom', 'Rio'], ['Ana', 'Oslo'], ['Zoe', 'Paris'], ['Eva', 'Rome'], ['Sam', 'Cairo'], ['Ben', 'Quito'], ['Mia', 'Tokyo']] as const;
export const FIND = 'Mia';
const SORTED = DATA.map(([name], row) => ({ name, row })).sort((a, b) => (a.name < b.name ? -1 : 1));
const LOOK = 0.4, JUMP = 0.4, READ = 0.3, AFTER = 1; // seconds: one look in the index, the way to the row, reading one row, how long the end is shown

export const meta: DemoMeta = {
  alt: 'A table with 8 rows in no order. Beside it, a sorted list of the names has an arrow to the right row. Without the list, all the rows are read.',
  toggle: 'Database index',
  replay: 'Replay',
};

/** The places looked at in the sorted index, always in the middle of what is left, and the rows read in the table. */
export function search(on: boolean) {
  const looked: number[] = [];
  if (!on) return { looked, read: DATA.map((_, row) => row) };
  for (let low = 0, high = SORTED.length - 1; ;) {
    const middle = Math.floor((low + high) / 2), { name, row } = SORTED[middle]!;
    looked.push(middle);
    if (name === FIND) return { looked, read: [row] };
    if (name < FIND) low = middle + 1; else high = middle - 1;
  }
}

export function indexText(on: boolean) {
  const slow = 'Shown much slower than real life.', { length } = search(on).read;
  return on
    ? `The search finds ${FIND} in the sorted index, so it reads only ${length} of ${DATA.length} rows. ${slow}`
    : `Without it, the search goes row by row: it reads ${length} of ${DATA.length} rows to find ${FIND}. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const starts = (on: boolean) => (on ? search(on).looked.length * LOOK + JUMP : 0); // when the first row is read
  const length = (_: number, on: boolean) => starts(on) + search(on).read.length * READ + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => indexText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, line, label } = pen, { looked, read } = search(on);
      const side = small ? 14 : 28, top = H * 0.16, high = (H * 0.68) / DATA.length, size = small ? 13 : 15;
      const index: Box = { x: side, y: top, w: small ? 112 : 150, h: high * DATA.length };
      const table: Box = { x: W * 0.47, y: top, w: W * 0.53 - side, h: index.h }, city = table.x + table.w * 0.48;
      const middle = (row: number) => top + (row + 0.5) * high, text = (row: number) => middle(row) + size * px * 0.35;
      const reads = Math.floor(clamp((u - starts(on)) / READ, 0, read.length) + 1e-6); // rows read so far
      const under = top + index.h + 24 * px, over = top - 14, asks = `Find “${FIND}”`;

      label(asks, side, over);
      label('table', table.x, over);
      box(pen, table, '#fff');
      for (const row of read.slice(0, reads)) box(pen, { ...table, y: top + row * high, h: high }, LIGHT_GREY);
      for (let row = 1; row < DATA.length; row++) line([[table.x, top + row * high], [table.x + table.w, top + row * high]], INK, 1);
      line([[city, top], [city, top + table.h]], INK, 1);
      outline(pen, table);
      DATA.forEach(([name, place], row) => {
        label(name, table.x + 12, text(row), { size });
        label(place, city + 12, text(row), { size });
        if (name === FIND && read.indexOf(row) < reads && reads) outline(pen, { ...table, y: top + row * high, h: high }, INK, 4);
      });
      label(`${reads} of ${DATA.length} rows read`, table.x + table.w / 2, under, { size: small ? 14 : 15, align: 'center' });

      if (!on) {
        const x = table.x - 22, end = mix(over - 5 * px, top + table.h, clamp(u / (read.length * READ)));
        const points: [number, number][] = [[side + textWidth(pen, asks, 15) + 8, over - 5 * px], [x, over - 5 * px], [x, end]];
        if (end > top + 12) arrow(pen, points, INK, { width: 2.4, head: 10 });
        return;
      }
      markedBox(pen, index);
      const step = Math.min(looked.length - 1, Math.floor(u / LOOK)), entry = looked[step]!, found = looked.length * LOOK;
      box(pen, { ...index, y: top + entry * high, h: high }, SUN);
      SORTED.forEach(({ name }, i) => label(name, index.x + 14, text(i), { size }));
      label('index', index.x + index.w / 2, under, { align: 'center' });
      const part = clamp((u - found) / JUMP), from = index.x + index.w + 2, to = table.x - 9;
      if (part > 0.1) arrow(pen, [[from, middle(entry)], [mix(from, to, part), mix(middle(entry), middle(read[0]!), part)]], SUN, { width: 4, head: 16 });
    },
  });
};
