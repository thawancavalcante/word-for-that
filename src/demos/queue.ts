import { box, markedBox } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const JOBS = 6, WORK = 1; // how many jobs come in, and the seconds that the worker needs for one
const COMES = 0.6, MOVES = 0.25; // seconds: the jobs come in, a job moves one place
export const STILL = 2.5; // seconds of work when the figure stops, in the middle of a job

export const meta: DemoMeta = {
  alt: 'The coyote is a worker at a table. Jobs with numbers wait in line, and it takes the next one when it has finished the one before.',
  toggle: 'Queue',
  replay: 'Replay',
};

/** Every job after `t` seconds of work: where it is, and which part of it is done. Without a queue the worker shares its time between all of them. */
export function jobs(t: number, on: boolean) {
  return Array.from({ length: JOBS }, (_, i) => {
    const part = clamp(on ? t / WORK - i : t / (JOBS * WORK));
    return { part, place: part === 1 ? 'done' : on && t < i * WORK ? 'waiting' : 'worker' } as const;
  });
}

const count = (t: number, on: boolean, where: string) => jobs(t, on).filter(({ place }) => place === where).length;

export function queueText(on: boolean) {
  const done = count(STILL, on, 'done');
  return on
    ? `The worker, a program, does one job at a time. ${done} are done, and ${count(STILL, on, 'waiting')} wait their turn.`
    : `Without it, the worker does all ${JOBS} jobs at once. After the same time, ${done || 'none'} of them is done.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => COMES + STILL;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => queueText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, line, label } = pen, t = Math.max(0, u - COMES);
      const w = small ? 36 : 46, h = w * 1.2, gap = 5, ground = H * 0.76, side = small ? 10 : 28;
      const lane = { x: side, y: ground - h - 16, w: (JOBS - 1) * (w + gap) + gap + 4, h: h + 16 };
      const table = { x: small ? 304 : 402, y: ground - (small ? 40 : 52), w: w * 2 + gap + 8 };
      const done = W - side - w - (small ? 6 : 20), hero = (lane.x + lane.w + table.x) / 2;

      if (on) markedBox(pen, lane);
      line([[lane.x, ground], [W - side, ground]], INK);
      line([[table.x, table.y], [table.x + table.w, table.y]], INK, 4);
      for (const x of [table.x + 8, table.x + table.w - 8]) line([[x, table.y], [x, ground]], INK);

      // With a queue all jobs move one place at a time: the line, the table, the pile of finished jobs.
      const steps = Array.from({ length: JOBS }, (_, i) => glide(t, (i + 1) * WORK, MOVES)).reduce((a, b) => a + b);
      const at = (job: number, place: number): [number, number] =>
        place > 0 ? [lane.x + lane.w - 2 - place * (w + gap), ground - h - 8]
        : place === 0 ? [table.x + table.w / 2 - w / 2, table.y - h - 3]
        : [done, ground - (job + 1) * (h + gap)];
      jobs(t, on).forEach(({ part }, i) => {
        const place = Math.max(-1, i - steps), k = place - Math.floor(place), from = at(i, Math.floor(place)), to = at(i, Math.ceil(place));
        const [x, y] = on
          ? [mix(from[0], to[0], k), mix(from[1], to[1], k)]
          : [table.x + 4 + (i % 2) * (w + gap), table.y - h - 3 - Math.floor(i / 2) * (h + gap)];
        const card = { x: x - (1 - glide(u, 0, COMES)) * W, y, w, h };
        box(pen, card, '#fff');
        box(pen, { ...card, y: y + h * (1 - part), h: h * part }, LIGHT_GREY);
        box(pen, card, 'transparent', INK);
        label(`${i + 1}`, card.x + w / 2, y + h / 2 + 5 * px, { align: 'center' });
      });
      pen.hero(hero, ground, 0, 0, true, INK, 0, small ? 1.38 : 1.85);

      const y = ground + 25 * px, size = small ? 14 : 15;
      if (on) label(`${count(t, on, 'waiting')} waiting`, lane.x + lane.w / 2, y, { size, align: 'center' });
      label('worker', (hero + table.x + table.w) / 2 - 12, y, { size, align: 'center' });
      label(`${count(t, on, 'done')} done`, small ? W - side : done + w / 2, y, { size, align: small ? 'right' : 'center' });
    },
  });
};
