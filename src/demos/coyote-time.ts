import { pageValue } from '../lib/prompt';
import { DT, LATE, LEVELS, RUN, scripted, Sim, type Level, type Point, type Run, type SimEvent } from './lib/coyote-sim';
import { spoken } from './lib/language';
import { clamp, drawHero, GREY, INK, NARROW, sizeCanvas, SUN, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const STILL = 21; // physics steps after the press shown when still
export const TAGS = 14; // physics steps after the press when the names appear
const TAG = 13; // size of the names
const MEASURE = 18; // the narrowest zone with room for two arrow heads
export const LABEL_END = 62; // how far past the ledge the label may reach: the jump curve comes next
const KEYS: Record<string, string> = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j' };
const millis = (value: number) => pageValue(value, { unit: 'ms' });

export const meta: DemoMeta = {
  alt: 'The coyote runs off a ledge and jumps late: inside the time window the jump counts, outside it the coyote falls. Playable figure. Arrow keys to run, Space to jump, Escape to leave.',
  replay: 'Replay the late jump',
  hint: 'Click to play: arrows run, Space jumps',
  playable: true,
};

function drawGround(c: CanvasRenderingContext2D, { ground, H }: Level) {
  for (const g of ground) {
    const end = g.x + g.w;
    c.save();
    c.beginPath();
    c.rect(g.x, g.y, g.w, H);
    c.clip();
    c.strokeStyle = GREY;
    c.lineWidth = 1;
    c.beginPath();
    for (let x = g.x - H; x < end + H; x += 9) {
      c.moveTo(x, g.y);
      c.lineTo(x - H, g.y + H);
    }
    c.stroke();
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    if (g.x > 0) {
      c.moveTo(g.x, H + 4);
      c.lineTo(g.x, g.y);
    } else c.moveTo(g.x, g.y);
    c.lineTo(end, g.y);
    if (g.x <= 0) c.lineTo(end, H + 4);
    c.stroke();
  }
}

/** Where a jump still counts: as wide as the run covers in `ms`. */
function drawZone(c: CanvasRenderingContext2D, { ground: [first] }: Level, ms: number, px: number) {
  const y = first!.y, from = first!.x + first!.w, to = from + (RUN * ms) / 1000, low = y + 26, measured = to - from >= MEASURE;
  c.fillStyle = ZONE;
  c.fillRect(from, y - 58, to - from, 58);
  c.strokeStyle = SUN;
  c.lineWidth = 2.2;
  c.setLineDash([4, 3]);
  c.beginPath();
  c.moveTo(from, y);
  c.lineTo(to, y);
  c.moveTo(to, y - 58);
  c.lineTo(to, measured ? low + 7 : y);
  c.stroke();
  c.setLineDash([]);
  if (measured) {
    c.beginPath();
    c.moveTo(from + 2, low);
    c.lineTo(to, low);
    c.moveTo(from + 8, low - 4);
    c.lineTo(from + 2, low);
    c.lineTo(from + 8, low + 4);
    c.moveTo(to - 6, low - 4);
    c.lineTo(to, low);
    c.lineTo(to - 6, low + 4);
    c.stroke();
  }
  c.fillStyle = INK;
  c.font = `600 ${15 * px}px Franklin`;
  c.textAlign = 'center';
  const text = spoken(c, millis(ms));
  c.fillText(text, Math.min((from + to) / 2, from + LABEL_END - c.measureText(text).width / 2), y - 68);
  c.textAlign = 'left';
}

function trail(c: CanvasRenderingContext2D, points: Point[], color: string, dash: number[], width: number) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.lineCap = 'round';
  c.beginPath();
  points.forEach((p, i) => (i ? c.lineTo(p.x, p.y - 20) : c.moveTo(p.x, p.y - 20)));
  c.stroke();
  c.restore();
}

/** Where "without" ends, and its base line: under his feet and a little behind, because behind him there is a wall and below him the path goes on. */
export const underFeet = (a: Point, px: number) => ({ right: a.x + 8, base: a.y + 5 + 0.72 * TAG * px });

/** "with" above his head, "without" under his feet, so neither sits on a path or a wall. The second one falls out of the figure with him. */
function tags(c: CanvasRenderingContext2D, a: Point, b: Point, px: number) {
  c.fillStyle = INK;
  c.font = `600 ${TAG * px}px Franklin`;
  c.textAlign = 'center';
  c.fillText(spoken(c, 'with'), b.x + 4, b.y - 54);
  c.textAlign = 'right';
  const { right, base } = underFeet(a, px);
  c.fillText(spoken(c, 'without'), right, base);
  c.textAlign = 'left';
}

/** What the text says about the replay and the still. Only the replay is slowed: while playing, pressText and others take its place. */
export function replayText(windowMs: number, on: boolean) {
  const slow = 'Shown slower than real life.';
  if (!on) return `Without coyote time, a jump pressed ${millis(LATE)} after the ledge is ignored, so the coyote falls. ${slow}`;
  // Of all the values of the control, only 80 starts with a vowel sound.
  return `Same late jump, pressed ${millis(LATE)} after the ledge. ${windowMs === 80 ? 'An' : 'A'} ${millis(windowMs)} window ${windowMs >= LATE ? 'catches it' : 'is too short, so the coyote falls anyway'}. ${slow}`;
}

/** What the text says after a press while playing. */
export function pressText({ type, late }: Extract<SimEvent, { late: number }>, windowMs: number, on: boolean) {
  // Rounded so that a jump never seems on time, and a miss never seems inside the window.
  if (type === 'jump') return late > 0 ? `Pressed ${millis(Math.max(1, Math.round(late)))} after the ledge. Coyote time saved it.` : 'Jumped from the ground, on time.';
  return `Pressed ${millis(Math.ceil(late))} after the ledge. ${on ? `The window is ${millis(windowMs)}` : 'Coyote time is off'}, so nothing happened.`;
}

export const create: DemoModule['create'] = (canvas, { value, calm, stage, pads, say }) => {
  const c = canvas.getContext('2d')!;
  let win = value, on = true, level = LEVELS.wide, px = 1, width = 0;
  let mode: 'still' | 'replay' | 'play' = 'still';
  let runs: { with: Run; without: Run }, sim: Sim;
  let raf = 0, last = 0, clock = 0;
  let frame = 0; // physics step shown by the replay
  let left = 0, deadFor = 0; // seconds: not simulated yet, since he fell
  let press = false, byPads = false;
  const held = new Set<string>();
  const activeWindow = () => (on ? win : 0);

  const rerun = () => { runs = { without: scripted(level, 0), with: scripted(level, win) }; };
  const draw = () => {
    c.clearRect(0, 0, level.W, level.H);
    c.lineJoin = 'round';
    c.textBaseline = 'alphabetic';
    drawGround(c, level);
    if (on) drawZone(c, level, win, px);
    if (mode === 'play') return drawHero(c, sim, INK, { t: clock, dir: sim.dir });

    const { with: b, without: a } = runs, pressed = a.press!; // both runs press at the same step
    const i = mode === 'still' ? pressed.i + STILL : Math.floor(frame);
    const until = mode === 'still' ? Infinity : i; // the still shows the whole path
    const past = i >= pressed.i;
    const color = on && past ? SUN : INK;
    const at = ({ pts }: Run) => pts[Math.min(i, pts.length - 1)]!;
    trail(c, a.pts.slice(pressed.i - 20, Math.max(pressed.i - 20, until)), INK, [2, 6], 1.6);
    if (on) trail(c, b.pts.slice(pressed.i, Math.max(pressed.i, until)), SUN, [], 2.6);
    if (past) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(pressed.x, pressed.y - 20, 4.5, 0, 7);
      c.fill();
    }
    drawHero(c, at(a), INK, { t: clock });
    if (!on) return;
    drawHero(c, at(b), color, { t: clock, width: past ? 2.4 : 1.8 });
    if (b.ok && !at(b).on && i >= pressed.i + TAGS) tags(c, at(a), at(b), px);
  };

  const report = () => say(replayText(win, on));
  const release = () => {
    held.clear();
    press = false;
    for (const pad of pads) pad.classList.remove('down');
  };
  const rest = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    mode = 'still';
    delete stage.dataset.playing;
    release();
    report();
    draw();
  };

  const playStep = () => {
    clock += DT;
    sim.win = activeWindow();
    sim.step((held.has('r') ? 1 : 0) - (held.has('l') ? 1 : 0), press);
    press = false;
    const e = sim.ev;
    if (e && 'late' in e) say(pressText(e, win, on));
    if (sim.dead && (deadFor += DT) > 0.45) {
      deadFor = 0;
      sim.reset();
    }
  };
  const tick = (now: number) => {
    const dt = clamp((now - last) / 1000, 0, 0.05); // the first frame time can be before performance.now()
    last = now;
    if (mode === 'replay') {
      const { i } = runs.without.press!;
      const near = frame > i - 16 && frame < i + 40; // slower around the press
      frame += dt * 120 * (near ? 0.16 : 0.55);
      clock += dt * 0.5;
      const end = Math.max(runs.without.pts.length, on ? runs.with.pts.length : 0) + 30;
      if (frame >= end) return rest();
    } else {
      for (left += dt; left >= DT; left -= DT) playStep();
    }
    draw();
    raf = requestAnimationFrame(tick);
  };
  const go = (next: 'replay' | 'play') => {
    mode = next;
    stage.dataset.playing = '';
    last = performance.now();
    left = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  };
  const play = () => {
    if (mode === 'play') return;
    sim.reset();
    deadFor = 0;
    say('You have control. Run off the ledge, then jump late.');
    go('play');
  };
  const replay = () => {
    release();
    frame = Math.max(0, runs.without.press!.i - 62);
    report();
    go('replay');
  };

  stage.addEventListener('keydown', (e) => {
    if (e.target !== stage || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') {
      byPads = false; // leaves play mode even when a pad was used last
      return stage.blur();
    }
    const key = KEYS[e.code];
    if (key || e.code === 'ArrowDown') e.preventDefault(); // no scrolling
    if (!key || e.repeat) return;
    byPads = false;
    play();
    if (key === 'j') press = true;
    else held.add(key);
  });
  stage.addEventListener('keyup', (e) => held.delete(KEYS[e.code] ?? ''));
  stage.addEventListener('blur', () => {
    if (mode === 'play' && !byPads) rest();
    else release();
  });
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    byPads = false;
    play();
  });
  for (const pad of pads) {
    const key = pad.dataset.pad!;
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); // keeps the focus where it is
      pad.setPointerCapture(e.pointerId);
      byPads = true;
      play();
      pad.classList.add('down');
      if (key === 'j') press = true;
      else held.add(key);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      pad.addEventListener(end, () => {
        held.delete(key);
        pad.classList.remove('down');
      });
    }
    pad.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone
  }

  const size = () => {
    const w = stage.clientWidth;
    if (!w || w === width) return;
    width = w;
    const next = w < NARROW ? LEVELS.narrow : LEVELS.wide;
    const changed = next !== level;
    level = next;
    px = sizeCanvas(canvas, w, level.W, level.H);
    if (changed) {
      rerun();
      sim = new Sim(level, activeWindow());
      if (mode === 'replay') return rest(); // its frames belong to the other level
    }
    draw(); // resizing clears the bitmap
  };
  rerun();
  sim = new Sim(level, win);
  size();
  new ResizeObserver(size).observe(stage);
  report();
  document.fonts.ready.then(draw);

  return {
    replay,
    set(next) {
      win = next;
      rerun();
      if (mode !== 'play') return rest();
      say(`Coyote time is on: ${millis(win)}.`);
      draw();
    },
    toggle(next) {
      on = next;
      if (mode === 'play') {
        say(on ? `Coyote time is on: ${millis(win)}.` : 'Coyote time is off. Only jumps from the ground count.');
        draw();
      } else if (calm) rest();
      else replay();
    },
    stop: rest,
  };
};
