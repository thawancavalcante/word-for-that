import { arrow } from './lib/arrow';
import { taskLine, twoTasks } from './lib/programming';
import { box, dot, markedBox } from './lib/shapes';
import { INK, SUN, thickness, timeline, type Pen } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const LONG = 3; // seconds of the figure
/** When each task wants the file, how long it takes from opening to saving, and the pause after a wait. In parts of the line of time. */
const ARRIVES = { A: 0.14, B: 0.3 };
const TAKES = 0.3;
const PAUSE = 0.14;

export const meta: DemoMeta = {
  alt: 'Two lines of time, one for each task, and one file between them. While task A has the file, it is locked and task B waits. At the end, the file has the text of both.',
  toggle: 'Lock',
  replay: 'Replay',
};

interface Turn { arrives: number; opens: number; saves: number; file: string }

/** The turn of each task, and the file after it saves. A task saves what it found in the file when it opened it, and its own letter. */
export function turns(lock: boolean): { A: Turn; B: Turn } {
  const A = { arrives: ARRIVES.A, opens: ARRIVES.A, saves: ARRIVES.A + TAKES, file: 'A' };
  const opens = lock ? A.saves + PAUSE : ARRIVES.B;
  return { A, B: { arrives: ARRIVES.B, opens, saves: opens + TAKES, file: `${opens < A.saves ? '' : A.file}B` } };
}

export const lockText = (lock: boolean) =>
  lock
    ? 'B waits until A has saved the file. Then B opens it and adds to it, so the file keeps the text of both. Not shown at real speed.'
    : 'Without it, both open the empty file. B saves last, over the file of A, so the text of A is lost. Not shown at real speed.';

/** Everything on the line of the file grows with the texts, up to a limit. */
const unit = (px: number) => Math.min(px, 1.4);

/** A sheet of paper with a folded corner, and the letters that are in it. */
function file({ c, px, label }: Pen, x: number, y: number, text: string, size: number) {
  const h = 19 * unit(px), w = 15.5 * unit(px), fold = w * 0.55;
  c.beginPath();
  c.moveTo(x - w, y - h);
  c.lineTo(x + w - fold, y - h);
  c.lineTo(x + w, y - h + fold);
  c.lineTo(x + w, y + h);
  c.lineTo(x - w, y + h);
  c.closePath();
  c.moveTo(x + w - fold, y - h);
  c.lineTo(x + w - fold, y - h + fold);
  c.lineTo(x + w, y - h + fold);
  c.fillStyle = '#fff';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.lineJoin = 'round';
  c.stroke();
  label(text, x, y + 9 * unit(px), { size, align: 'center' });
}

/** The time in which one task has the file, up to now: a closed piece of its line, with a padlock in the middle of the `whole` piece. */
function locked(pen: Pen, from: number, to: number, y: number, whole: number) {
  const { c, px } = pen, k = unit(px), h = 15 * k, x = (from + whole) / 2;
  markedBox(pen, { x: from, y: y - h, w: to - from, h: 2 * h });
  if (to < x + 10 * k) return; // the padlock needs its room
  c.beginPath();
  c.arc(x, y - 3 * k, 5 * k, Math.PI, 0);
  c.lineTo(x + 5 * k, y);
  c.moveTo(x - 5 * k, y - 3 * k);
  c.lineTo(x - 5 * k, y);
  c.strokeStyle = INK;
  c.lineWidth = thickness(px, 2.4);
  c.stroke();
  box(pen, { x: x - 8 * k, y: y - k, w: 16 * k, h: 11 * k }, SUN, INK, 1.8, 2);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LONG,
    rest: () => LONG,
    say: (_, lock) => lockText(lock),
    draw(pen, u, _, lock) {
      const { W, H, px, small, line, label } = pen;
      const place = twoTasks(pen), { x0, x, middle, gap, size } = place, now = u / LONG;
      const sheet = Math.max(x0, 22 + textWidth(pen, 'file', size) + 15.5 * unit(px)); // after the name of its line
      const { A, B } = turns(lock), half = 19 * unit(px);

      line([[x0, middle], [W - 14, middle]], INK, 1.4, [2, 6]);
      label('file', 14, middle + 5, { size });
      if (lock) for (const { opens, saves } of [A, B]) if (now > opens) locked(pen, x(opens), x(Math.min(now, saves)), middle, x(saves) - half);
      file(pen, sheet, middle, '', size);

      for (const [name, turn, side] of [['A', A, -1], ['B', B, 1]] as const) {
        const y = middle + side * gap, words = y + side * 14 + (side < 0 ? 0 : 11) * px;
        taskLine(pen, place, y, `task ${name}`, { arrives: turn.arrives, starts: turn.opens }, now);
        for (const [at, text, from, to] of [[turn.opens, 'opens', middle + side * (lock ? 20 * unit(px) : 4), y - side * 11], [turn.saves, `saves ${name}`, y - side * 11, middle + side * (half + 5)]] as const) {
          if (now < at) continue;
          arrow(pen, [[x(at), from], [x(at), to]], INK, { head: 7 });
          dot(pen, x(at), y, 6, INK);
          label(text, x(at), words, { size, align: 'center' });
        }
        if (now >= turn.saves) file(pen, x(turn.saves), middle, turn.file, size);
      }
      if (now >= B.saves) label(lock ? 'A and B are in the file' : 'A is lost', W - 14, H - 16, { size: small ? 16 : 20, align: 'right' });
    },
  });
