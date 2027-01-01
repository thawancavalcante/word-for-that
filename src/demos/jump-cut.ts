import { cleanNumber, pageValue } from '../lib/prompt';
import { outline } from './lib/shapes';
import { glide, GREY, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame, playhead, soundBars, talker } from './lib/video';

/** The talk, in seconds: words, then the pause after them. One pause falls inside each step of the control, and one is above 1 s. */
const TALK = [
  { words: 0.6, pause: 0.5 },
  { words: 0.5, pause: 0.9 },
  { words: 0.6, pause: 0.3 },
  { words: 0.7, pause: 1.2 },
  { words: 0.5, pause: 0.7 },
  { words: 0.6, pause: 0 },
];
/** Where he is in the shot after a cut, one place for each piece of words: to the side and how close, from -1 to 1. */
const PLACES = [[-0.95, -0.5], [0, 0.2], [0.9, 0.4], [-0.9, -0.3], [0, 0.2], [0.9, -0.2]] as const;
const SHIFT = 0.04; // the part of the way to the next place that he moves in a pause that stays

interface Piece { from: number; to: number }

const words: Piece[] = [];
const pauses: Piece[] = [];
let end = 0;
for (const { words: spoken, pause } of TALK) {
  words.push({ from: end, to: end + spoken });
  if (pause) pauses.push({ from: end + spoken, to: end + spoken + pause });
  end += spoken + pause;
}
export const WHOLE = cleanNumber(end);

const longestPause = pauses.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));
const middleOf = ({ from, to }: Piece) => (from + to) / 2;

const seconds = (value: number) => pageValue(value, { unit: 's' });

/** The pauses that go: all that are longer than the one that may stay. */
export const removed = (longest: number, on: boolean) => (on ? pauses.filter(({ from, to }) => to - from > longest + 1e-6) : []);

/** What stays of the talk, in its own seconds. */
export function kept(longest: number, on: boolean): Piece[] {
  let from = 0;
  const pieces = removed(longest, on).map((gone) => {
    const piece = { from, to: gone.from };
    from = gone.to;
    return piece;
  });
  return [...pieces, { from, to: WHOLE }];
}

export const lengthAfter = (longest: number, on: boolean) =>
  cleanNumber(kept(longest, on).reduce((sum, { from, to }) => sum + to - from, 0));

/** The second of the talk that is on the screen at second `u` of the result. */
export function sourceTime(u: number, longest: number, on: boolean) {
  let left = u;
  const pieces = kept(longest, on);
  for (const { from, to } of pieces) {
    if (left < to - from) return from + left;
    left -= to - from;
  }
  return WHOLE;
}

/** How loud he speaks at second s of the talk. 0 in the pauses. */
export function speech(s: number) {
  const piece = words.find(({ from, to }) => s >= from && s <= to);
  return piece ? 0.35 + 0.65 * Math.abs(Math.sin(s * 11) * Math.cos(s * 4.3)) : 0;
}

/**
 * Where he is at second s of the talk. In a pause that stays he only shifts a little. After a cut he is in the next place.
 * The figure makes the cuts move him more than the pauses do, so that the jump is easy to see.
 */
export function place(s: number, longest: number, on: boolean) {
  const gone = removed(longest, on);
  let [side, near]: readonly [number, number] = PLACES[0];
  for (const [i, pause] of pauses.entries()) {
    if (s <= pause.from) break;
    const next = PLACES[i + 1]!, k = (gone.includes(pause) ? 1 : SHIFT) * glide(s, pause.from, pause.to - pause.from);
    side = mix(side, next[0], k);
    near = mix(near, next[1], k);
  }
  return { side, near };
}

export function jumpCutText(longest: number, on: boolean) {
  if (!on) return `Without jump cuts, every pause stays and the talk takes ${seconds(WHOLE)}.`;
  const n = removed(longest, on).length;
  return `${n} ${n === 1 ? 'pause' : 'pauses'} longer than ${seconds(longest)} ${n === 1 ? 'is' : 'are'} removed. The talk takes ${seconds(lengthAfter(longest, on))}, not ${seconds(WHOLE)}.`;
}

export const meta: DemoMeta = {
  alt: 'The coyote talks on a small screen. Below, a strip of the talk with its long pauses marked, and a shorter strip where the pieces are joined.',
  replay: 'Replay',
  toggle: 'Jump cut', // off, nothing is cut: "Longest pause kept" off would say the opposite
};

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: lengthAfter,
    // Right after the first cut. Without cuts, in the middle of the longest pause, where he says nothing.
    rest: (longest, on) => (on ? kept(longest, on)[0]!.to + 0.1 : middleOf(longestPause)),
    say: jumpCutText,
    draw(pen, u, longest, on, moving) {
      const { c, W, px, small, line, label } = pen;
      const size = small ? 14 : 15, now = sourceTime(u, longest, on);
      const gone = removed(longest, on), pieces = kept(longest, on), after = lengthAfter(longest, on);
      const x0 = 14, x = (s: number) => x0 + (s * (W - x0 - 20 - 36 * px)) / WHOLE;

      // The screen: he talks, and at a cut he is somewhere else at once.
      const high = small ? 112 : 156, screen = { x: x0, y: 12, w: high * 1.7, h: high };
      const cut = pieces.findLast(({ from }) => from > 0 && now >= from && now - from < 0.25);
      const before = cut && gone.find(({ to }) => to === cut.from)!.from;
      frame(pen, screen, () => {
        if (before !== undefined && !moving) talker(pen, screen, place(before, longest, on), 0, GREY);
        talker(pen, screen, place(now, longest, on), speech(now));
      });

      const beside = screen.x + screen.w + 16 * px;
      const note = on ? ['at each cut, the', 'coyote is suddenly', 'in another place'] : ['no cuts,', 'long pauses'];
      note.forEach((text, i) => label(text, beside, screen.y + high / 2 + ((i - (note.length - 1) / 2) * 22 + 5) * px, { size }));

      const tall = small ? 40 : 50, top = screen.y + high + 14 + 20 * px;
      const strip = (from: number, to: number, y: number) => outline(pen, { x: from, y, w: to - from, h: tall });
      label(on ? 'before' : 'the talk', x0, top - 8 * px, { size });
      label(seconds(WHOLE), x(WHOLE) + 10, top + tall / 2 + 5 * px, { size });
      for (const { from, to } of gone) {
        c.fillStyle = ZONE;
        c.fillRect(x(from), top, x(to) - x(from), tall);
      }
      label('pause', x(middleOf(longestPause)), top - 8 * px, { size, align: 'center' });
      strip(x(0), x(WHOLE), top);
      const bars = { height: tall - 12, step: 0.1 };
      for (const { from, to } of words) soundBars(pen, { from, to, x, y: top + tall / 2, played: moving && !on ? now : WHOLE, ...bars }, speech);
      if (!on) return playhead(pen, x(u), top + tall + 16, top + 6); // from below, clear of the names

      // The pieces, joined: each pause closes into one cut.
      const low = top + tall + (small ? 34 : 44);
      let at = 0;
      const cuts: number[] = [];
      for (const { from, to } of pieces) {
        const shift = from - at, put = (s: number) => x(s - shift);
        for (const w of words) if (w.from >= from - 1e-6 && w.to <= to + 1e-6) soundBars(pen, { from: w.from, to: w.to, x: put, y: low + tall / 2, played: moving ? now : WHOLE, ...bars }, speech);
        at += to - from;
        cuts.push(at);
      }
      cuts.pop(); // the end of the talk
      strip(x(0), x(after), low);
      gone.forEach(({ from, to }, i) => {
        const joined = x(cuts[i]!);
        c.fillStyle = ZONE;
        c.beginPath();
        c.moveTo(x(from), top + tall);
        c.lineTo(x(to), top + tall);
        c.lineTo(joined, low);
        c.closePath();
        c.fill();
        for (const s of [from, to]) line([[x(s), top], [x(s), top + tall], [joined, low]], SUN, 1.6);
        line([[joined, low], [joined, low + tall]], SUN, 3);
      });
      label('after', x0, low + tall + 6 + size * px, { size });
      label(seconds(after), x(after) + 10, low + tall / 2 + 5 * px, { size });
      label('cut', x(cuts[cuts.length - 1]!), low + tall + 6 + size * px, { size, align: 'center' });
      if (moving) line([[x(u), low - 6], [x(u), low + tall + 4]], INK, 2);
    },
  });
