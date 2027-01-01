import { arrow } from './lib/arrow';
import { bomb } from './lib/bomb';
import { drawFireball } from './lib/game-design';
import { drawEnemy } from './lib/game-dev';
import { box, rays } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const TUFTS = 5; // of grass, from the coyote to the bomb
const THROW = 0.4, FLY = 0.35, SPREAD = 0.3, TOSS = 0.45, HOLD = 0.5; // seconds
export const LANDS = THROW + FLY, BANG = LANDS + TUFTS * SPREAD;
const END = BANG + TOSS + HOLD;

export const meta: DemoMeta = {
  alt: 'Two rules above: fire burns grass, and fire sets off bombs. Below, the coyote lights the grass, the fire runs along it to a bomb, and the bomb throws an enemy into the air.',
  replay: 'Replay',
  toggle: 'Emergent gameplay',
};

/** What burns at second u: how many tufts of grass, and if the bomb went off. Without the two rules, nothing does. */
export function burning(u: number, on: boolean) {
  if (!on || u < LANDS) return { tufts: 0, bang: false };
  return { tufts: Math.min(TUFTS, Math.floor((u - LANDS) / SPREAD + 1e-6) + 1), bang: u >= BANG - 1e-6 };
}

export const emergentText = (on: boolean) => (on
  ? 'Fire runs along the grass to the bomb, and the bomb throws the enemy into the air. Nobody planned that: two rules met.'
  : 'Without it, fire only hurts enemies, as planned. Grass and bombs are decoration, so nothing happens here.');

/** Blades of grass at (x, floor), and a flame over them when they burn. */
function grass({ c }: Pen, x: number, floor: number, k: number, flame?: string) {
  c.save();
  c.translate(x, floor);
  c.scale(k, k);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  if (flame) {
    c.beginPath();
    c.moveTo(0, -2);
    c.bezierCurveTo(-17, -4, -11, -20, -5, -25);
    c.quadraticCurveTo(-4, -19, 0, -18);
    c.quadraticCurveTo(4, -27, 1, -37);
    c.bezierCurveTo(16, -27, 17, -4, 0, -2);
    c.fillStyle = flame;
    c.fill();
    c.stroke();
  }
  c.beginPath();
  for (const [foot, tip, high] of [[-5, -10, 11], [0, 0, 15], [5, 10, 11]] as const) {
    c.moveTo(foot, 0);
    c.lineTo(tip, flame ? -high * 0.45 : -high);
  }
  c.stroke();
  c.restore();
}

function smallBomb(pen: Pen, x: number, floor: number, k: number) {
  pen.c.save();
  pen.c.translate(x, floor);
  pen.c.scale(k, k);
  bomb(pen, 0, 0);
  pen.c.restore();
}

/** A star with uneven points: the explosion. */
function burst({ c }: Pen, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 - Math.PI / 2, far = i % 2 ? r * 0.6 : r * (i % 4 ? 0.86 : 1);
    c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.lineJoin = 'round';
  c.stroke();
}

export const create: DemoModule['create'] = (canvas, options) => timeline(canvas, options, {
  slow: 1,
  length: () => END,
  rest: () => END,
  say: (_value, on) => emergentText(on),
  draw(pen, u, _value, on) {
    const { W, H, px, small, line, label, hero } = pen;
    const q = small ? 0.9 : 1.2, k = small ? 1.15 : 1.55, unit = 14 * px, floor = H - 18, { tufts, bang } = burning(u, on);

    // The rules, as cards. Without the effect there is only one, for one planned use.
    const gap = small ? 10 : 20, card = { y: gap, w: (W - gap * 3) / 2, h: unit * 2.95 + 56 * q };
    const rules = on ? ['Fire burns grass', 'Fire sets off bombs'] : ['Fire hurts enemies'];
    const size = Math.min(...rules.map((text) => fitted(pen, text, 15, card.w - 14)));
    const low = card.y + card.h - 10, mids = on ? [gap + card.w / 2, W - gap - card.w / 2] : [W / 2];
    rules.forEach((text, i) => {
      const mid = mids[i]!;
      box(pen, { x: mid - card.w / 2, y: card.y, w: card.w, h: card.h }, '#fff', INK, 2, 10);
      label(on ? `Rule ${i + 1}` : 'The only rule', mid, card.y + unit * 1.35, { size, align: 'center' });
      label(text, mid, card.y + unit * 2.6, { size, align: 'center' });
      drawFireball(pen.c, mid - 48 * q, low - 17 * q, 8 * q);
      arrow(pen, [[mid - 28 * q, low - 17 * q], [mid - 2 * q, low - 17 * q]], INK);
      if (!on) return drawEnemy(pen, mid + 38 * q, low, q);
      if (!i) return grass(pen, mid + 38 * q, low, q, '#fff');
      smallBomb(pen, mid + 38 * q, low - 4 * q, 0.5 * q);
      rays(pen, mid + 38 * q, low - 16 * q, [-2.7, 3, -0.45, 0.14], 18 * q, 26 * q);
    });

    // The place where they meet.
    const he = { x: 34 * k }, bombX = W * 0.665, enemyX = bombX + 62 * k;
    const first = he.x + 70 * k, step = (bombX - 50 * k - first) / (TUFTS - 1), tuft = (i: number) => first + i * step;
    line([[0, floor], [W, floor]], INK);
    for (let i = 0; i < TUFTS; i++) grass(pen, tuft(i), floor, 0.85 * k, i < tufts ? SUN : undefined);
    hero(he.x, floor, 0, 0, true, INK, 0, k);
    const way = (u - THROW) / FLY;
    // Beside grass that cannot burn, the fireball stays where it fell.
    if (way > 0 && (way < 1 || !on)) drawFireball(pen.c, mix(he.x + 30 * k, first - 18 * k, clamp(way)), floor - mix(26, 8, clamp(way)) * k, 7 * k);

    const up = bang ? 1 - (1 - clamp((u - BANG) / TOSS)) ** 2 : 0, rise = 52 * k * up, side = 30 * k * up;
    if (bang) burst(pen, bombX, floor - 32 * k, mix(24, 36, up) * k, SUN);
    else smallBomb(pen, bombX, floor, 0.75 * k);
    pen.c.save();
    pen.c.translate(enemyX + side, floor - rise);
    pen.c.rotate(0.35 * up);
    drawEnemy(pen, 0, 0, 0.9 * k);
    pen.c.restore();

    // Which rule did what: from its card to the place.
    const from = card.y + card.h + 6;
    if (tufts) arrow(pen, [[mids[0]!, from], [mids[0]!, floor - 42 * k]], SUN, { width: 3 });
    if (bang) arrow(pen, [[bombX, from], [bombX, floor - 78 * k]], SUN, { width: 3 });
  },
});
