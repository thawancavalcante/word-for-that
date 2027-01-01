import { arrow } from './lib/arrow';
import { cross, drawTable, rowBox, tableRow, type TableAt } from './lib/programming';
import { clamp, glide, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

/** The owners with their numbers, the pets with the number of their owner, and a new pet whose owner is not there. */
export const OWNERS = [['1', 'Ana'], ['2', 'Ben'], ['3', 'Eva']] as const;
export const PETS = [['Rex', '2'], ['Kit', '3'], ['Bo', '3']] as const;
export const NEW = ['Max', '7'] as const;
const GROW = 0.35, WAIT = 0.4, MOVE = 0.6, AFTER = 0.8; // seconds: one arrow, the pause before Max, his way to the table, how long the end is shown

export const meta: DemoMeta = {
  alt: 'A table of pets and a table of owners. The owner column has numbers, with an arrow from each to the right owner. A pet with the number of no owner is refused.',
  toggle: 'Foreign key',
  replay: 'Replay',
};

/** The row of an owner, or nothing when nobody has that number. */
export function ownerRow(number: string) {
  const row = OWNERS.findIndex(([own]) => own === number);
  return row < 0 ? undefined : row;
}

/** The pets in the table after the new one was sent to it. */
export const saved = (on: boolean) => (on && ownerRow(NEW[1]) === undefined ? [...PETS] : [...PETS, NEW]);

export const keyText = (on: boolean) => `${on
  ? `There is no owner ${NEW[1]}, so the database refuses ${NEW[0]}, the new pet.`
  : `Without it, the database saves ${NEW[0]}, the new pet, although there is no owner ${NEW[1]}.`} Shown slower than real life.`;

export const create: DemoModule['create'] = (canvas, options) => {
  const comes = (on: boolean) => WAIT + (on ? PETS.length * GROW : 0); // when Max starts to move
  const length = (_: number, on: boolean) => comes(on) + MOVE + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => keyText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen, side = small ? 14 : 28, y = small ? 46 : 58, high = small ? 36 : 43;
      const pets: TableAt = { x: side, y, high, columns: small ? [80, 86] : [105, 115] };
      const right = small ? [106, 80] : [120, 100], owners: TableAt = { x: W - side - right[0]! - right[1]!, y, high, columns: right };
      const edge = rowBox(pets, 0).x + rowBox(pets, 0).w, middle = (row: number) => y + (row + 1.5) * high;
      const place = rowBox(pets, PETS.length), below = H - side - high, enters = saved(on).length > PETS.length;
      const max = { ...place, y: enters ? mix(below, place.y, glide(u, comes(on), MOVE)) : below };
      const done = u >= comes(on) + MOVE, at = max.y + high / 2;

      drawTable(pen, pets, 'pets', ['name', 'owner'], PETS, on ? 1 : undefined);
      drawTable(pen, owners, 'owners', ['number', 'name'], OWNERS);
      if (on) PETS.forEach(([, owner], i) => {
        const part = clamp(u / GROW - i), to = middle(ownerRow(owner)!);
        if (part > 0.1) arrow(pen, [[edge + 3, middle(i)], [mix(edge, owners.x - 6, part), mix(middle(i), to, part)]], SUN, { width: 3, head: 13 });
      });
      tableRow(pen, pets, max, NEW);
      if (max.y === below) label('new pet', side, below - 8 * px);
      if (!done) return;
      if (enters) arrow(pen, [[edge + 8, at], [owners.x - 8, at]], INK, { width: 2.4, head: 10, dash: [6, 6] });
      else cross(pen, (edge + owners.x) / 2, at, 11, 4);
      label(`no owner ${NEW[1]}`, owners.x, at + 5 * px);
    },
  });
};
