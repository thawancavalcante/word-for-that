import { arrow } from './lib/arrow';
import { cross, taskLine, twoTasks } from './lib/programming';
import { dot } from './lib/shapes';
import { INK, timeline, ZONE, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const TICKETS = 1;
const LONG = 3; // seconds of the figure
/** When each buyer arrives, and how long it takes from the check to the purchase. In parts of the line of time. */
const ARRIVES = { A: 0.1, B: 0.26 };
const TAKES = 0.38;
const REFUSED = 0.28; // from the check to "sold out"
const PAUSE = 0.1; // after a wait, until the check

export const meta: DemoMeta = {
  alt: 'Two lines of time, one for each buyer, and one ticket between them. Both buyers see that 1 ticket is left before either one buys it.',
  toggle: 'Race condition',
  replay: 'Replay',
};

interface Visit { arrives: number; checks: number; sees: number; done: number; buys: boolean }

/** What happens to each buyer. With the race nobody waits. Without it, B waits until A is done. */
export function sale(race: boolean): { A: Visit; B: Visit; sold: number } {
  const A = { arrives: ARRIVES.A, checks: ARRIVES.A, sees: TICKETS, done: ARRIVES.A + TAKES, buys: true };
  const checks = race ? ARRIVES.B : A.done + PAUSE;
  const sees = checks < A.done ? TICKETS : TICKETS - 1;
  const B = { arrives: ARRIVES.B, checks, sees, done: checks + (sees ? TAKES : REFUSED), buys: sees > 0 };
  return { A, B, sold: [A, B].filter((visit) => visit.buys).length };
}

/** The time in which both have checked and neither has bought. Undefined when there is none. */
export function overlap(race: boolean): [number, number] | undefined {
  const { A, B } = sale(race);
  const from = Math.max(A.checks, B.checks), to = Math.min(A.done, B.done);
  return from < to ? [from, to] : undefined;
}

export const raceText = (race: boolean) =>
  race
    ? 'Both check before either one buys, so both see 1 left: 2 sold, but there was only 1 ticket. Not shown at real speed.'
    : 'It works because B waits until A is done, and only then checks: 0 left. Not shown at real speed.';

/** Half the height of a ticket. */
const half = (px: number) => 12 * Math.min(px, 1.4);

/** A paper ticket with a number, or empty when a buyer holds it. */
function ticket({ c, px, label }: Pen, x: number, y: number, text = '') {
  const h = half(px), w = h * 1.4, bite = h * 0.32;
  c.beginPath();
  c.moveTo(x - w, y - h);
  c.lineTo(x + w, y - h);
  c.arc(x + w, y, bite, -Math.PI / 2, Math.PI / 2, true);
  c.lineTo(x + w, y + h);
  c.lineTo(x - w, y + h);
  c.arc(x - w, y, bite, Math.PI / 2, -Math.PI / 2, true);
  c.closePath();
  c.fillStyle = '#fff';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.stroke();
  if (text) label(text, x, y + 5 * px, { align: 'center' });
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LONG,
    rest: () => LONG,
    say: (_, race) => raceText(race),
    draw(pen, u, _, race) {
      const { c, W, H, px, small, line, label } = pen;
      const place = twoTasks(pen), { x0, x, middle, gap, size } = place, now = u / LONG;
      const { A, B, sold } = sale(race);
      const both = overlap(race);

      if (both && now > both[0]) {
        c.fillStyle = ZONE;
        c.fillRect(x(both[0]), middle - gap - 14, x(Math.min(now, both[1])) - x(both[0]), 2 * gap + 28);
      }
      line([[x0, middle], [W - 14, middle]], INK, 1.4, [2, 6]);
      label('ticket', 14, middle + 5, { size });
      ticket(pen, x0, middle, `${TICKETS}`);

      for (const [name, visit, side] of [['buyer A', A, -1], ['buyer B', B, 1]] as const) {
        const y = middle + side * gap, words = y + side * (half(px) + 6) + (side < 0 ? -4 : 11) * px;
        const say = (text: string, k: number) => label(text, x(k), words, { size, align: 'center' });
        const toBuyer = (k: number, dash?: number[]) => arrow(pen, [[x(k), middle + side * 4], [x(k), y - side * (half(px) + 4)]], INK, { dash, head: 7 });
        taskLine(pen, place, y, name, { arrives: visit.arrives, starts: visit.checks }, now);
        if (now >= visit.checks) {
          toBuyer(visit.checks, [4, 6]);
          dot(pen, x(visit.checks), y, 6, INK);
          say(`${small ? '' : 'sees '}${visit.sees} left`, visit.checks);
        }
        if (now < visit.done) continue;
        if (visit.buys) {
          toBuyer(visit.done);
          ticket(pen, x(visit.done), y);
          say('buys', visit.done);
        } else {
          cross(pen, x(visit.done), y, 7);
          say('sold out', visit.done);
        }
      }
      if (now >= A.done) ticket(pen, x(A.done), middle, `${TICKETS - 1}`);
      if (now >= B.done) label(`${sold} sold, ${TICKETS} ticket`, W - 14, H - 16, { size: small ? 16 : 20, align: 'right' });
    },
  });
