import { outline, rays, type Box } from './shapes';
import { drawHero, GREY, INK, LIGHT_GREY, SUN, ZONE, type Pen } from './shared';
import { soundBar } from './sound';
import { measure } from './time';

const SHADE = '#e4e4e4'; // shot two, on both tracks

/** A frame of video. What `inside` draws is cut at its border. */
export function frame({ c }: Pen, { x, y, w, h }: Box, inside: () => void, sky = '#fff') {
  const shape = () => { c.beginPath(); c.roundRect(x, y, w, h, 6); };
  c.save();
  shape();
  c.clip();
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  inside();
  c.restore();
  c.save();
  shape();
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.stroke();
  c.restore();
}

/** The place of a picture whose turn has not come yet. */
export const waiting = (pen: Pen, at: Box) => outline(pen, at, '#d0d0d0', 1.6);

/** Where the camera points: the middle of the picture, and how much of the scene fits in its width. A smaller `wide` is closer. */
export interface Camera { x: number; y: number; wide: number }

/** World units of the figure per unit of the scene. */
export const zoom = (at: Box, camera: Camera) => at.w / camera.wide;

/** Draws a scene in its own units, with its 0, 0 at x, y and `k` world units for each of its units. Lines keep their width at any size. Labels are not adapted: write them outside. */
export function placed(pen: Pen, x: number, y: number, k: number, scene: (pen: Pen) => void) {
  const { c } = pen;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  scene({
    ...pen,
    line: (points, color, width = 2, dash = []) => pen.line(points, color, width / k, dash.map((d) => d / k)),
    hero: (hx, hy, vx, vy, on, color, t = 0, scale = 1) => drawHero(c, { x: hx, y: hy, vx, vy, on }, color, { t, scale, width: 2.6 / k / scale }),
  });
  c.restore();
}

/** A scene seen through a frame. `scene` draws with the pen it gets, in units of the scene. `lean` is in degrees: the camera leans to its right, so the picture turns to the left. */
export function view(pen: Pen, at: Box, camera: Camera & { lean?: number }, scene: (pen: Pen) => void, sky?: string) {
  const k = zoom(at, camera);
  const mx = at.x + at.w / 2, my = at.y + at.h / 2;
  frame(pen, at, () => {
    if (camera.lean) { // around the middle of the picture
      pen.c.translate(mx, my);
      pen.c.rotate((-camera.lean * Math.PI) / 180);
      pen.c.translate(-mx, -my);
    }
    placed(pen, mx - camera.x * k, my - camera.y * k, k, scene);
  }, sky);
}

/** The front of a house on ground at height 0, with its left wall at x. It is 80 wide and 90 high. Without `withWindow` it has only a door. */
export function house({ line }: Pen, x = -40, withWindow = false) {
  line([[x, 0], [x, -54]], INK);
  line([[x + 80, 0], [x + 80, -54]], INK);
  line([[x - 10, -54], [x + 40, -90], [x + 90, -54], [x - 10, -54]], INK);
  line([[x + 14, 0], [x + 14, -34], [x + 34, -34], [x + 34, 0]], INK);
  if (withWindow) panes({ line }, { x: x + 48, y: -42, w: 20, h: 20 });
}

/** A window with four panes. */
export function panes(pen: Pick<Pen, 'line'>, at: Box) {
  const { x, y, w, h } = at;
  pen.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], INK);
  pen.line([[x + w / 2, y], [x + w / 2, y + h]], INK, 1.6);
  pen.line([[x, y + h / 2], [x + w, y + h / 2]], INK, 1.6);
}

/** The desert without the coyote: ground at height 0 and a mountain. */
export function land({ line }: Pen) {
  line([[-400, 0], [400, 0]], INK);
  line([[54, 0], [77, -27], [90, -12], [98, -19], [115, 0]], INK);
  line([[71, -20], [75, -16.5], [78, -20], [81.5, -16], [84, -19]], INK, 1.6);
  for (const [x, y, w] of [[-62, 12, 9], [-34, 17, 13], [20, 10, 8], [44, 24, 16], [88, 13, 11]] as const) line([[x, y], [x + w, y]], INK, 1.6);
}

/** The scene for `view`: the coyote at 0, on ground at height 0, looks right to a mountain. One unit is one unit of the coyote, who is 46 high. */
export function desert(pen: Pen) {
  land(pen);
  pen.hero(0, 0, 0, 0, true, INK);
}

/** Shot one of the topic drawing: a mountain. */
export function mountain({ line }: Pen, { x, y, w, h }: Box, width = 2) {
  const at = (points: [number, number][]) => points.map(([a, b]) => [x + a * w, y + b * h] as [number, number]);
  line(at([[0, 0.92], [0.4, 0.2], [0.63, 0.61], [0.76, 0.42], [1, 0.86]]), INK, width);
  line(at([[0.29, 0.4], [0.37, 0.48], [0.42, 0.4], [0.5, 0.5], [0.54, 0.45]]), INK, width * 0.8);
}

/** Shot two of the topic drawing: a sun on the horizon. */
export function sun(pen: Pen, { x, y, w, h }: Box, width = 2) {
  const { c, line } = pen, mx = x + w * 0.5, my = y + h * 0.74, r = Math.min(w * 0.2, h * 0.32);
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.beginPath();
  c.arc(mx, my, r, Math.PI, 0);
  c.stroke();
  c.restore();
  rays(pen, mx, my, [1.1, 1.3, 1.5, 1.7, 1.9].map((q) => q * Math.PI), r * 1.35, r * 1.75, INK, width);
  line([[x, my], [x + w, my]], INK, width);
}

/** The coyote talks to the camera inside a frame. `side` and `near` say where he stands and how close, from -1 to 1. `loud` is 0 when he says nothing. */
export function talker({ line, hero }: Pen, at: Box, { side, near }: { side: number; near: number }, loud: number, color = INK) {
  const scale = (at.h / 72) * (1 + near * 0.12), x = at.x + at.w * (0.42 + side * 0.2), floor = at.y + at.h - 10;
  hero(x, floor, 0, 0, true, color, 0, scale);
  if (!loud) return;
  for (const [i, q] of [-0.5, 0, 0.5].entries()) {
    const a = 31 * scale, b = a + (6 + 9 * (i === 1 ? loud : 1 - loud * 0.5)) * scale * 0.8;
    line([[x + Math.cos(q) * a, floor - 27 * scale + Math.sin(q) * a * 0.7], [x + Math.cos(q) * b, floor - 27 * scale + Math.sin(q) * b * 0.7]], INK, 2.2);
  }
}

/** A height: a line from top to bottom with a short mark at each end. `measure` does the same from left to right. */
export function measureDown({ line }: Pen, x: number, from: number, to: number, color = INK, width = 3) {
  line([[x, from], [x, to]], color, width);
  for (const y of [from, to]) line([[x - 7, y], [x + 7, y]], color, width);
}

/** The mark of the moment that is on the screen, as in the topic drawing. The head is at `from` and points to `to`, down or up. */
export function playhead({ c, line }: Pen, x: number, from: number, to: number) {
  const d = to > from ? 8 : -8;
  line([[x, from], [x, to]], INK, 2);
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(x - 8, from - d);
  c.lineTo(x + 8, from - d);
  c.lineTo(x + 8, from);
  c.lineTo(x, from + d);
  c.lineTo(x - 8, from);
  c.closePath();
  c.fill();
}

/** Bars of sound between the seconds `from` and `to`. `level` goes from 0 to 1, `x` turns seconds into a place. Bars after `played` are faint. */
export function soundBars(
  pen: Pen,
  { from, to, x, y, height, played = Infinity, step = 0.1 }: { from: number; to: number; x: (s: number) => number; y: number; height: number; played?: number; step?: number },
  level: (s: number) => number,
) {
  const wide = (x(1) - x(0)) * step * 0.45;
  const count = Math.floor((to - from) / step + 1e-6);
  const edge = (to - from - count * step) / 2; // the same space at both ends
  for (let i = 0; i < count; i++) {
    const s = from + edge + (i + 0.5) * step;
    soundBar(pen, x(s) - wide / 2, y, wide, level(s) * height, INK, s <= played);
  }
}

/** How loud a tune is at second s, 0 to 1. Only for the picture. */
export const tune = (s: number) => 0.45 + 0.4 * Math.abs(Math.sin(s * 6.3));

/** How loud someone talks at second s, 0 to 1. */
export const talk = (s: number) => 0.2 + 0.8 * Math.abs(Math.sin(s * 8.3 + 0.7) * Math.cos(s * 2.9));

/** A cut from shot one to shot two: where the picture and the sound change, in seconds. */
interface Split {
  seconds: number; // the whole figure, left to right
  cut: number; // the picture changes
  change: number; // the sound changes
  now: number;
  moving: boolean;
  levels: [(s: number) => number, (s: number) => number]; // how loud each shot is
  nameTwo?: number; // where the name of shot two starts on its picture, when the still would cover it
  gap?: string; // the time between the two changes, marked in yellow
}

/** Which shot is seen and which one is heard at second `now`. */
export const shots = (now: number, cut: number, change: number) => ({ seen: now < cut ? 1 : 2, heard: now < change ? 1 : 2 });

/** A small screen with what is seen and heard now, above two tracks: picture and sound. Everything of shot two is grey. */
export function splitCut(pen: Pen, { seconds, cut, change, now, moving, levels, nameTwo = cut, gap }: Split) {
  const { c, W, px, small, label } = pen;
  const size = small ? 14 : 15;
  const x0 = 20 + (small ? 54 : 58) * px, x = (s: number) => x0 + (s * (W - x0 - 12)) / seconds;
  const { seen, heard } = shots(now, cut, change);

  const high = small ? 122 : 158, screen = { x: 12, y: 12, w: high * 1.6, h: high };
  frame(pen, screen, () => (seen === 1 ? mountain(pen, screen, 2.4) : sun(pen, screen, 2.4)));
  const beside = screen.x + screen.w + 16 * px;
  label(`you see shot ${seen}`, beside, 12 + high / 2 - 8 * px, { size });
  label(`you hear shot ${heard}`, beside, 12 + high / 2 + 16 * px, { size });

  const tall = small ? 52 : 62, picture = screen.y + high + 34, low = picture + tall + 6;
  const clip = (from: number, to: number, y: number, fill: string) => {
    const at = { x: x(from), y, w: x(to) - x(from), h: tall };
    c.fillStyle = fill;
    c.fillRect(at.x, at.y, at.w, at.h);
    outline(pen, at);
  };
  clip(0, cut, picture, '#fff');
  clip(cut, seconds, picture, SHADE);
  const icon = { y: picture + 8, w: (tall - 16) * 1.4, h: tall - 16 };
  mountain(pen, { x: x(0) + 9, ...icon }, 1.8);
  sun(pen, { x: x(nameTwo) + 9, ...icon }, 1.8);
  for (const [n, from] of [[1, 0], [2, nameTwo]] as const) label(`shot ${n}`, x(from) + icon.w + 18, picture + tall / 2 + 5 * px, { size });

  clip(0, change, low, '#fff');
  clip(change, seconds, low, SHADE);
  const middle = low + tall / 2, a = x(Math.min(cut, change)), b = x(Math.max(cut, change));
  if (gap) {
    c.fillStyle = '#fff';
    c.fillRect(a, low, b - a, tall);
    c.fillStyle = ZONE;
    c.fillRect(a, low, b - a, tall);
  }
  const bars = { x, y: middle, height: tall - 14, played: moving ? now : seconds };
  soundBars(pen, { from: 0, to: change, ...bars }, levels[0]);
  soundBars(pen, { from: change, to: seconds, ...bars }, levels[1]);
  if (gap) {
    const rule = low + tall + 14;
    outline(pen, { x: a, y: low, w: b - a, h: tall }, SUN, 2.4);
    measure(pen, a, b, rule, SUN, 2.4);
    label(gap, (a + b) / 2, rule + 8 + size * px, { size, align: 'center' });
  }
  label('picture', 12, picture + tall / 2 + 5 * px, { size });
  label('sound', 12, middle + 5 * px, { size });

  playhead(pen, x(now), picture - 12, low + tall + 5);
}

/** Where a camera stands on the line it can move along, and where it points: 0 is straight ahead, a positive number of degrees is to the right. */
export interface Aim { x: number; turn: number }

/** Something in front of the camera, `deep` units away from its line. `map` is its size on the plan. `draw` has the ground at height 0. */
export interface Thing { x: number; deep: number; map?: number; draw: (pen: Pen) => void }

export const ANGLE = 44; // degrees that fit in the picture, on the plan too

/** Where a thing is for the camera. `across` is -1 at the left edge of the picture, 0 in the middle and 1 at the right edge. */
export function seenFrom(aim: Aim, thing: Pick<Thing, 'x' | 'deep'>) {
  const angle = (Math.atan2(thing.x - aim.x, thing.deep) * 180) / Math.PI - aim.turn;
  return { across: angle / (ANGLE / 2), far: Math.hypot(thing.x - aim.x, thing.deep) };
}

/** Short lines on the ground, so that one sees the ground pass. */
export const stones = (places: [number, number][]): Thing[] =>
  places.map(([x, deep]) => ({ x, deep, draw: ({ line }) => line([[-7, 0], [7, 0]], INK, 1.6) }));

/** What the camera sees. Near things are bigger and lower. */
function lens(pen: Pen, at: Box, aim: Aim, things: Thing[]) {
  const { line } = pen, eye = at.y + at.h * 0.48;
  const feet = (far: number) => eye + (24 * at.h) / far;
  frame(pen, at, () => {
    line([[at.x, feet(115)], [at.x + at.w, feet(115)]], INK);
    const seen = things.map((thing) => ({ thing, ...seenFrom(aim, thing) })).filter(({ across }) => Math.abs(across) < 3);
    for (const { thing, across, far } of seen.sort((a, b) => b.far - a.far)) {
      placed(pen, at.x + (at.w / 2) * (1 + across), feet(far), (0.8 * at.h) / far, thing.draw);
    }
  });
}

/** A camera from above. It points up when `turn` is 0. */
function cameraAbove({ c }: Pen, color: string) {
  c.save();
  c.strokeStyle = color;
  c.fillStyle = '#fff';
  c.lineWidth = 2.4;
  c.lineJoin = 'round';
  for (const [x, y, w, h] of [[-5, -20, 10, 9], [-10, -12, 20, 25]] as const) {
    c.beginPath();
    c.roundRect(x, y, w, h, 2.5);
    c.fill();
    c.stroke();
  }
  c.restore();
}

/** One camera at two moments. Above: what it sees at the start and now. Below: the same place from above, with the camera at both moments. */
interface Move {
  start: Aim;
  now: Aim;
  moving: boolean;
  before: Thing[]; // what stands there at the start
  things: Thing[]; // and now
  was?: Thing; // where the one who moves was at the start, in grey on the plan
  under: (pen: Pen) => void; // what the camera stands on, on the plan
  mark: (pen: Pen) => void; // the movement, in yellow, on the plan
}

export function cameraMove(pen: Pen, { start, now, moving, before, things, was, under, mark }: Move) {
  const { c, W, H, px, small, label } = pen;
  const size = small ? 14 : 15, gap = small ? 16 : 24, w = (W - 24 - gap) / 2, h = w * (small ? 0.54 : 0.52), names = 10 + h + 6 + size * px;
  const one = { x: 12, y: 10, w, h }, two = { ...one, x: 12 + w + gap };
  lens(pen, one, start, before);
  lens(pen, two, now, things);
  label('at the start', one.x + w / 2, names, { size, align: 'center' });
  label(moving ? 'now' : 'at the end', two.x + w / 2, names, { size, align: 'center' });

  // The plan. Its 0, 0 is on the line of the camera, and things that are deeper are higher up.
  const room = H - names - 12, k = room / 180;
  const cone = ({ x, turn }: Aim, last: boolean) => {
    c.save();
    c.translate(x, 0);
    c.rotate((turn * Math.PI) / 180);
    const half = (ANGLE / 2) * (Math.PI / 180), long = 146, side = Math.sin(half) * long, deep = Math.cos(half) * long;
    if (last) {
      const alpha = c.globalAlpha;
      c.globalAlpha = alpha * 0.45;
      c.fillStyle = LIGHT_GREY;
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, long, -Math.PI / 2 - half, -Math.PI / 2 + half);
      c.fill();
      c.globalAlpha = alpha;
    }
    c.beginPath(); // open at the far end: the camera sees further than the plan
    c.moveTo(-side, -deep);
    c.lineTo(0, 0);
    c.lineTo(side, -deep);
    c.strokeStyle = last ? INK : GREY;
    c.lineWidth = 2;
    c.setLineDash(last ? [] : [5, 6]);
    c.stroke();
    c.restore();
  };
  const body = (p: Pen, { x, turn }: Aim, color: string) => {
    c.save();
    c.translate(x, 0);
    c.rotate((turn * Math.PI) / 180);
    cameraAbove(p, color);
    c.restore();
  };
  placed(pen, W / 2, H - 24 * k, k, (p) => {
    under(p);
    cone(start, false);
    cone(now, true);
    for (const { x, deep, map, draw } of was ? [was, ...things] : things) if (map) placed(p, x, -deep, map, draw);
    if (start.x !== now.x) body(p, start, GREY);
    mark(p);
    body(p, now, INK);
  });
  ['from', 'above'].forEach((text, i) => label(text, 12, H - 10 - (1 - i) * (size + 3) * px, { size }));
}
