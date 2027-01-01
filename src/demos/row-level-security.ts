import { arrow } from './lib/arrow';
import { drawTable, rowBox, type TableAt } from './lib/programming';
import { box, dot, markedBox, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, mix, timeline } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

/** The table: whose note it is, and the note. */
export const NOTES = [['Ana', 'rent'], ['Ben', 'gift'], ['Ana', 'trip']] as const;
const USERS = ['Ana', 'Ben'] as const; // on the left and on the right of the table
const WAIT = 0.4, STEP = 0.7, MOVE = 0.5, AFTER = 0.8; // seconds: nothing is sent yet, from row to row, one arrow, how long the end is shown

export const meta: DemoMeta = {
  alt: 'A database table with three notes: two of Ana and one of Ben. Ana and Ben both ask for all notes. A rule around the table sends Ana only her two notes, and Ben only his one.',
  toggle: 'Row level security',
  replay: 'Replay',
};

/** The places in the table of the rows that this user gets. */
export const rowsFor = (user: string, on: boolean) => NOTES.flatMap(([owner], i) => (!on || owner === user ? [i] : []));

export const rowText = (on: boolean) => `${on
  ? `Both ask for all notes. Row by row, the rule gives Ana her ${rowsFor('Ana', true).length} and Ben his ${rowsFor('Ben', true).length}.`
  : `Without it, both get all ${NOTES.length} notes. Ana can read Ben’s note, and Ben can read Ana’s.`} Shown slower than real life.`;

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => WAIT + (NOTES.length - 1) * STEP + MOVE + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => rowText(on),
    draw(pen, u, _, on) {
      const { W, px, small, line, label } = pen, side = small ? 14 : 28, size = small ? 13 : 15, high = small ? 40 : 50;
      const columns = small ? [84, 66] : [104, 96], wide = columns[0]! + columns[1]!, edge = small ? 10 : 16;
      const top = small ? 50 : 70, head = 30 * px, at: TableAt = { x: (W - wide) / 2, y: top + head, columns, high };
      const database: Box = { x: at.x - edge, y: top, w: wide + edge * 2, h: head + high * (NOTES.length + 1) + edge };
      const screen = { y: top, w: small ? 92 : 136, h: database.h }, bar = 22, under = top + database.h + 24 * px;
      const rule = 'rule: each user gets only their own rows';

      if (on) markedBox(pen, database, 4); else box(pen, database, '#fff', INK);
      if (on) label(rule, W / 2, top - 14, { size: fitted(pen, rule, size, W - side * 2), align: 'center' });
      drawTable(pen, at, 'notes', ['owner', 'note'], NOTES);
      label('database', W / 2, under, { size, align: 'center' });

      USERS.forEach((user, k) => {
        const x = k ? W - side - screen.w : side, near = k ? x - 6 : x + screen.w + 6, from = k ? database.x + database.w + 6 : database.x - 6;
        box(pen, { ...screen, x }, '#fff', INK);
        line([[x, top + bar], [x + screen.w, top + bar]], INK);
        for (const i of [0, 1]) dot(pen, x + 14 + i * 14, top + bar / 2, 3.5, INK);
        label(`${user} sees`, x + screen.w / 2, under, { size, align: 'center' });
        for (const i of rowsFor(user, on)) {
          const row = rowBox(at, i), y = row.y + row.h / 2, part = clamp((u - WAIT - i * STEP) / MOVE), note = { x: x + 9, y: row.y + 5, w: screen.w - 18, h: row.h - 10 };
          if (part > 0.3) arrow(pen, [[from, y], [mix(from, near, part), y]], INK, { width: 2.4, head: 9 });
          if (part < 1) continue;
          box(pen, note, LIGHT_GREY);
          label(NOTES[i]![1], note.x + note.w / 2, y + size * px * 0.35, { size, align: 'center' });
        }
      });
    },
  });
};
