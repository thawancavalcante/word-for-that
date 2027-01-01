/** Physics of the coyote time figure. No DOM, so the unit tests can check it. */
export const DT = 1 / 120;
export const RUN = 380;
export const LATE = 90; // ms: the scripted jump of the replay is always pressed this late
const JUMP = 690, GRAV = 2100, FOOT = 0.01, BODY = 13, TALL = 40;

interface Ground { x: number; y: number; w: number }
export interface Level { W: number; H: number; spawn: number; ground: Ground[] }
export interface Point { x: number; y: number; vx: number; vy: number; on: boolean }
export type SimEvent = { type: 'jump' | 'miss'; late: number } | { type: 'land' | 'fall' };
export interface Run { pts: Point[]; press: { x: number; y: number; i: number } | null; ok: boolean }

export const LEVELS: { wide: Level; narrow: Level } = {
  wide: { W: 640, H: 400, spawn: 70, ground: [{ x: -40, y: 290, w: 300 }, { x: 432, y: 290, w: 248 }] },
  narrow: { W: 460, H: 340, spawn: 30, ground: [{ x: -40, y: 236, w: 200 }, { x: 320, y: 236, w: 180 }] },
};

export class Sim {
  l: Level;
  win: number; // ms
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  dir = 1;
  t = 0;
  on = true;
  jumped = false;
  dead = false;
  off: number | null = null; // seconds since he walked off a ledge
  ev: SimEvent | null = null; // what happened in the last step

  constructor(level: Level, windowMs: number) {
    this.l = level;
    this.win = windowMs;
    this.reset();
  }

  reset() {
    Object.assign(this, { x: this.l.spawn, y: this.l.ground[0]!.y, vx: 0, vy: 0, dir: 1, on: true, off: null, jumped: false, dead: false, t: 0, ev: null });
  }

  /** Exact time since he crossed the ledge, inside the current step. */
  sinceEdge() {
    const past = Math.min(...this.l.ground.map((g) => Math.min(Math.abs(this.x - g.x - g.w), Math.abs(this.x - g.x))));
    return this.vx ? Math.min(DT, past / Math.abs(this.vx)) : 0;
  }

  step(dir: number, press: boolean) {
    this.ev = null;
    if (this.dead) return;
    this.t += DT;
    if (press) {
      const inWindow = this.off !== null && !this.jumped && this.off * 1000 <= this.win + 0.01;
      if (this.on || inWindow) {
        this.ev = { type: 'jump', late: this.on ? 0 : this.off! * 1000 };
        this.vy = -JUMP;
        this.on = false;
        this.jumped = true;
        this.off = null;
      } else if (this.off !== null) this.ev = { type: 'miss', late: this.off * 1000 };
    }
    if (dir) this.dir = dir;
    const target = dir * RUN, dv = 3400 * DT;
    this.vx += Math.max(-dv, Math.min(dv, target - this.vx));
    if (!this.on) this.vy += GRAV * DT;
    const y0 = this.y, was = this.on;
    this.x = Math.max(BODY, Math.min(this.l.W - BODY, this.x + this.vx * DT));
    this.y += this.vy * DT;
    this.on = false;
    for (const g of this.l.ground) {
      const over = this.x + FOOT > g.x && this.x - FOOT < g.x + g.w;
      if (over && this.vy >= 0 && y0 <= g.y + 0.01 && this.y >= g.y - 0.01) {
        this.y = g.y;
        this.vy = 0;
        this.on = true;
        if (!was) this.ev = this.ev || { type: 'land' };
        this.jumped = false;
        this.off = null;
      } else if (this.y > g.y + 4 && this.x + BODY > g.x && this.x - BODY < g.x + g.w) {
        this.x = this.x < g.x + g.w / 2 ? g.x - BODY : g.x + g.w + BODY;
        this.vx = 0;
      }
    }
    if (!this.on) this.off = this.jumped ? null : was ? this.sinceEdge() : this.off === null ? null : this.off + DT;
    if (this.y > this.l.H + TALL + 10) {
      this.dead = true;
      this.ev = { type: 'fall' };
    }
  }
}

/**
 * Same input every time: run right, press jump `late` ms after leaving the ledge.
 * The start is nudged so the press lands on exactly `late` ms instead of the next physics step.
 */
export function scripted(level: Level, windowMs: number, late = LATE, nudge: number | null = null): Run {
  const s = new Sim(level, windowMs), pts: Point[] = [];
  s.x -= nudge || 0;
  let pressed = false, press: Run['press'] = null, landed = 0;
  for (let i = 0; i < 400 && !s.dead && landed < 14; i++) {
    const now = !pressed && s.off !== null && s.off * 1000 >= late - 0.01;
    if (now) {
      const over = s.off! - late / 1000;
      if (nudge === null && over > 1e-5) return scripted(level, windowMs, late, over * RUN);
      pressed = true;
      press = { x: s.x, y: s.y, i };
    }
    s.step(landed ? 0 : 1, now);
    if (pressed && s.on) landed++;
    pts.push({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, on: s.on });
  }
  return { pts, press, ok: !s.dead };
}
