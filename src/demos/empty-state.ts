import { clickMark, pointer, pressPoint } from './lib/pointer';
import { box, markedBox } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, timeline } from './lib/shared';
import { fitted, readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize } from './lib/ui';

const CLICK = 1; // seconds until the button is clicked
const ADDED = 1.3; // seconds until the first project is there
const MESSAGE = 'Your projects will be here.';
const ACTION = 'Add the first project';
const PROJECT = 'My first project';
const SEARCH = 2.4; // seconds the pointer looks for something to click
const COPIES = [0, 0.8, 1.6]; // seconds at which it leaves a faint copy

export const meta: DemoMeta = {
  alt: 'A window called Projects with nothing in it yet. It says what will be here and has one button, which adds the first project.',
  replay: 'Replay',
  toggle: 'Empty state',
};

/** What the list shows at second u. */
export function listShows(u: number, on: boolean): 'nothing' | 'message' | 'project' {
  if (!on) return 'nothing';
  return u < ADDED ? 'message' : 'project';
}

/** Where the pointer is at second u with the effect off, as parts of the empty list: it goes around in loops and finds nothing. */
export function wander(u: number) {
  const k = glide(u, 0, SEARCH), turn = k * Math.PI * 3.4;
  return { x: 0.2 + 0.52 * k - 0.13 * Math.sin(turn), y: 0.46 + 0.32 * Math.cos(turn) };
}

export const emptyText = (on: boolean) =>
  on
    ? 'One line says what will be here, and one button adds the first project.'
    : 'Without it, the list is blank. Is it broken? There is nothing to click.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: (_, on) => (on ? 3.2 : SEARCH + 0.8),
    rest: (_, on) => (on ? CLICK - 0.01 : SEARCH),
    say: (_, on) => emptyText(on),
    draw(pen, u, _, on, moving) {
      const { c, H, px, line, label } = pen;
      const page = appWindow(pen, H - 20);
      const pad = 22, x = page.x + pad, w = page.w - pad * 2;

      const title = readable(px, 17, 22), head = title * px;
      label('Projects', x, page.y + 14 + head * 0.8, { size: title });
      const top = page.y + 26 + head;
      line([[x, top], [x + w, top]], INK, 2);
      const list = { x, y: top + 16, w, h: page.y + page.h - top - 34 };
      const shows = listShows(u, on);

      if (shows === 'nothing') {
        const at = (s: number) => { const p = wander(s); return { x: list.x + p.x * list.w, y: list.y + p.y * list.h }; };
        const path: [number, number][] = [];
        for (let s = 0; s < u; s += 0.02) path.push([at(s).x, at(s).y]);
        line(path, INK, 1.6, [2, 6]);
        for (const s of COPIES) if (s < u - 0.1) pointer(pen, at(s).x, at(s).y, [], 0.35);
        const tip = at(u);
        pointer(pen, tip.x, tip.y);
        if (u >= SEARCH) label('?', tip.x + 24 * Math.max(1, px * 0.85), tip.y + 4, { size: readable(px, 24, 32) });
        return;
      }

      const size = fitted(pen, MESSAGE, readable(px, 18, 24), list.w - 40), unit = size * px;
      const action = buttonSize(pen, ACTION, size);
      const middle = list.y + list.h / 2 - unit * 0.25;
      const press = { ...action, x: list.x + (list.w - action.w) / 2, y: middle + unit * 0.25 };
      if (shows === 'message') {
        markedBox(pen, list);
        label(MESSAGE, list.x + list.w / 2, middle - unit * 0.8, { size, align: 'center' });
        button(pen, ACTION, size, press, u >= CLICK);
        if (u >= CLICK) clickMark(pen, press);
      } else {
        const k = clamp((u - ADDED) / 0.25), row = unit * 3.2, y = list.y + (1 - k) * 14;
        c.globalAlpha = k;
        box(pen, { ...list, y, h: row }, '#fff', INK, 2, 4);
        const f = { x: list.x + unit, y: y + row / 2 - unit * 0.7, w: unit * 1.9, h: unit * 1.45 };
        c.beginPath(); // a folder
        c.moveTo(f.x, f.y + f.h);
        for (const [a, b] of [[0, -0.12], [0.4, -0.12], [0.52, 0.1], [1, 0.1], [1, 1]] as const) c.lineTo(f.x + a * f.w, f.y + b * f.h);
        c.closePath();
        c.fillStyle = LIGHT_GREY;
        c.fill();
        c.stroke();
        label(PROJECT, f.x + f.w + unit * 0.8, y + row / 2 + unit * 0.35, { size });
        c.globalAlpha = 1;
      }
      const tip = pressPoint(press), k = moving ? glide(u, 0, CLICK - 0.2) : 1;
      pointer(pen, mix(list.x + list.w * 0.12, tip.x, k), mix(list.y + list.h * 0.86, tip.y, k), [shows === 'message' && press]);
    },
  });
