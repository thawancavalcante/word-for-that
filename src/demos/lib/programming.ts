import { arrow } from './arrow';
import { box, dot, outline, type Box } from './shapes';
import { INK, LIGHT_GREY, mix, SUN, ZONE, type Pen } from './shared';
import { fitted, textWidth } from './text';

const SPAN = 1.72; // seconds from the start to the end of the lines

/** Two lines of time: what happens above, what the code does about it below. */
interface EventLines { start: number; top: number; low: number; x(seconds: number): number }

/** Where the two lines are. The names on the left have room for a word like "searches". */
export function eventLines({ W, H, px, small }: Pen): EventLines {
  // The name grows with px, so the line starts further right when the figure is narrow for its size.
  const start = small ? Math.max(84 * Math.min(px, 1.5), 22 + 67 * px) : Math.max(110, 22 + 73 * px);
  return { start, top: H * 0.3, low: H * 0.68, x: (s) => start + (s * (W - start - 24)) / SPAN };
}

export function drawEventLines({ W, small, line, label }: Pen, { start, top, low }: EventLines, above: string, below: string) {
  for (const [y, text] of [[top, above], [low, below]] as const) {
    line([[start - 8, y], [W - 10, y]], INK, 1.4);
    label(text, 14, y + 5, { size: small ? 14 : 15 });
  }
}

/** The time in which the code waits, between two moments in seconds. Draw it before the lines. */
export function waitZone({ c }: Pen, { top, low, x }: EventLines, from: number, to: number) {
  c.fillStyle = ZONE;
  c.fillRect(x(from), top - 14, x(to) - x(from), low - top + 28);
}

/** One time that the code acts: yellow when the effect decides it. `room` is the biggest radius, for dots that are close together. */
export const action = (pen: Pen, { low, x }: EventLines, seconds: number, on: boolean, room = Infinity) =>
  dot(pen, x(seconds), low, Math.min(room, 9 * Math.max(1, pen.px * 0.8)), on ? SUN : INK);

/** A way between the app and the server: from the edge of one box to the edge of the other. */
interface Way { from: number; to: number; y: number }

/** An app on the left, a server on the right, the way of the request and, below it, the way of the answer. `top` and `tall` are parts of the height of the figure. */
export function appAndServer({ W, H, small }: Pen, top = 0.18, tall = 0.54): { app: Box; server: Box; request: Way; answer: Way } {
  const side = small ? 14 : 28, y = H * top, w = small ? 118 : 156, h = H * tall;
  const app = { x: side, y, w, h }, server = { x: W - side - w, y, w, h };
  const left = app.x + w, right = server.x;
  return { app, server, request: { from: left, to: right, y: y + h * 0.3 }, answer: { from: right, to: left, y: y + h * 0.78 } };
}

/** The two boxes with their names below: the app is a window, the server a rack of three. What they hold is for the figure; `behind` draws what lies behind the lines of the server, and `serverName` is for a server that is not the app's own. */
export function drawAppAndServer(pen: Pen, { app, server }: { app: Box; server: Box }, behind?: () => void, serverName = 'server') {
  const { line, label, px } = pen, bar = 24;
  for (const [at, name] of [[app, 'app'], [server, serverName]] as const) {
    box(pen, at, '#fff', INK, 2 * Math.max(1, px * 0.8));
    const middle = Math.min(at.x + at.w / 2, pen.W - app.x - textWidth(pen, name, 15) / 2); // a long name stays inside the figure
    label(name, middle, at.y + at.h + 24 * px, { align: 'center' });
  }
  behind?.();
  line([[app.x, app.y + bar], [app.x + app.w, app.y + bar]], INK);
  for (const i of [0, 1]) dot(pen, app.x + 14 + i * 14, app.y + bar / 2, 3.5, INK);
  for (const i of [0, 1, 2]) {
    const y = server.y + (i * server.h) / 3;
    if (i) line([[server.x, y], [server.x + server.w, y]], INK);
    dot(pen, server.x + server.w - 14, y + server.h / 6, 3.5, INK);
  }
}

/** What the app shows, in one or two short lines in the middle of its window. */
export function appSays(pen: Pen, app: Box, ...lines: string[]) {
  const size = Math.min(...lines.map((text) => fitted(pen, text, 18, app.w - 18)));
  const step = size * pen.px * 1.25, first = app.y + 12 + app.h / 2 + size * pen.px * 0.35 - ((lines.length - 1) * step) / 2;
  lines.forEach((text, i) => pen.label(text, app.x + app.w / 2, first + i * step, { size, align: 'center' }));
}

/** Three dots in the window: the app waits. */
export function appWaits(pen: Pen, app: Box) {
  for (const i of [-1, 0, 1]) dot(pen, app.x + app.w / 2 + i * 18, app.y + 12 + app.h / 2, 4.5, INK);
}

/** A cross: this one failed or was refused. */
export function cross({ line }: Pen, x: number, y: number, r: number, width = 3) {
  line([[x - r, y - r], [x + r, y + r]], INK, width);
  line([[x - r, y + r], [x + r, y - r]], INK, width);
}

/** A message on its way, with its text above. `part` goes from 0, not sent, to 1, arrived. Yellow only when the message is the effect. */
export function message(pen: Pen, { from, to, y }: Way, part: number, text = '', color = INK) {
  if (part <= 0) return;
  arrow(pen, [[from, y], [mix(from, to, part), y]], color, color === SUN ? { width: 4, head: 16 } : { width: 2.4, head: 10 });
  if (text) pen.label(text, (from + to) / 2, y - 12 * pen.px, { size: fitted(pen, text, 15, Math.abs(to - from) - 20), align: 'center' });
}

/** Where a table is: its corner, the widths of its columns and the height of a row. The first row has the names of the columns. */
export interface TableAt { x: number; y: number; columns: number[]; high: number }

/** The box of a row. Row 0 is the first one with data; the row after the last is where a new one would go. */
export const rowBox = ({ x, y, columns, high }: TableAt, row: number): Box =>
  ({ x, y: y + (row + 1) * high, w: columns.reduce((sum, w) => sum + w, 0), h: high });

/** One row of a table, also for a row that is still outside of it. */
export function tableRow(pen: Pen, at: TableAt, row: Box, cells: readonly string[], fill = '#fff', marked?: number) {
  const size = pen.small ? 13 : 15;
  let x = row.x;
  box(pen, row, fill);
  at.columns.forEach((w, i) => {
    if (i === marked) for (const over of ['#fff', ZONE]) box(pen, { ...row, x, w }, over);
    outline(pen, { ...row, x, w }, INK, 1.4);
    if (cells[i]) pen.label(cells[i], x + 10, row.y + row.h / 2 + size * pen.px * 0.35, { size });
    x += w;
  });
}

/** A database table: its name above, the names of the columns in grey, then the rows. `marked` is the column that is the effect. */
export function drawTable(pen: Pen, at: TableAt, name: string, head: readonly string[], rows: readonly (readonly string[])[], marked?: number) {
  pen.label(name, at.x, at.y - 8 * pen.px);
  tableRow(pen, at, rowBox(at, -1), head, LIGHT_GREY, marked);
  rows.forEach((cells, i) => tableRow(pen, at, rowBox(at, i), cells, '#fff', marked));
  if (marked === undefined) return;
  const x = at.x + at.columns.slice(0, marked).reduce((sum, w) => sum + w, 0);
  outline(pen, { x, y: at.y, w: at.columns[marked]!, h: at.high * (rows.length + 1) }, SUN, 3);
}

/** Two tasks, each on its own line of time, and between them the thing that both want. `x` takes a part of the time, 0 to 1. */
interface TwoTasks { x0: number; middle: number; gap: number; size: number; x(part: number): number }

export function twoTasks({ W, px, small }: Pen): TwoTasks {
  const x0 = small ? 26 + 52 * px : Math.max(108, 28 + 62 * px);
  return { x0, middle: small ? 146 : 178, gap: small ? 78 : 96, size: small ? 13 : 15, x: (part) => x0 + part * (W - x0 - 14) };
}

/** The line of one task, with its name. It is dashed, and says "waits", from the moment the task arrives until it starts. */
export function taskLine({ W, line, label }: Pen, { x0, x, size }: TwoTasks, y: number, name: string, { arrives, starts }: { arrives: number; starts: number }, now: number) {
  const waited = Math.min(now, starts);
  label(name, 14, y + 5, { size });
  line([[x0, y], [x(arrives), y]], INK, 1.8);
  if (waited > arrives) line([[x(arrives), y], [x(waited), y]], INK, 1.8, [3, 7]);
  line([[x(Math.max(arrives, waited)), y], [W - 14, y]], INK, 1.8);
  if (starts > arrives && now >= arrives) label('waits', x((arrives + starts) / 2), y - 10, { size, align: 'center' });
}
