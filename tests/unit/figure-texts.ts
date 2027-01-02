import { vi } from 'vitest';
import { speak, type Words } from '../../src/demos/lib/language';
import type { DemoModule } from '../../src/demos/lib/types';
import type { Control } from '../../src/lib/schema';

/** The big and the small world in CSS pixels, and how wide a letter is, in parts of its size. Wide letters make a figure take its shorter names. */
const WORLDS = [[700, 0.5], [340, 0.5], [340, 1]] as const;
const STEP = 50; // ms between two frames of the replay. The coyote time figure never moves more than this in one frame

/** A canvas that draws nothing and gives each text to `draw`. */
function fakeCanvas(draw: (text: string) => void, measure: (text: string) => void, letter: number) {
  const canvas = { style: {}, width: 0, height: 0, getContext: () => context } as unknown as HTMLCanvasElement;
  const nothing = () => {};
  const known: Record<string | symbol, unknown> = {
    canvas,
    font: '',
    fillText: draw,
    strokeText: draw,
    measureText: (text: string) => (measure(text), { width: text.length * letter * parseFloat(/([\d.]+)px/.exec(known.font as string)?.[1] ?? '15') }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const dots = (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
  known.createImageData = dots;
  known.getImageData = (_x: number, _y: number, width: number, height: number) => dots(width, height);
  for (const name of ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern']) known[name] = () => ({ addColorStop: nothing });
  const context = new Proxy(known, { get: (all, name) => (name in all ? all[name] : nothing) });
  return canvas;
}

interface Collected { said: Set<string>; drawn: Set<string>; measured: Set<string> }

/** Everything that a figure says and draws: with each value of its control, on and off, in both widths, still and through the whole replay. */
export function textsOf({ create }: DemoModule, control?: Pick<Control, 'min' | 'max' | 'step'>, words?: Words): Collected {
  const said = new Set<string>(), drawn = new Set<string>(), measured = new Set<string>();
  const values = control ? Array.from({ length: Math.round((control.max - control.min) / control.step) + 1 }, (_, i) => control.min + i * control.step) : [0];
  let now = 0, next: FrameRequestCallback | undefined;
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('Path2D', class {});
  vi.stubGlobal('ImageData', class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} });
  vi.stubGlobal('ResizeObserver', class { observe() {} });
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => ((next = frame), 1));
  vi.stubGlobal('cancelAnimationFrame', () => { next = undefined; });
  vi.stubGlobal('document', {
    fonts: { ready: { then: (ready: () => void) => ready() } },
    createElement: () => fakeCanvas((text) => drawn.add(text), (text) => measured.add(text), 0.5),
  });
  try {
    for (const [clientWidth, letter] of WORLDS) {
      const canvas = fakeCanvas((text) => drawn.add(text), (text) => measured.add(text), letter);
      if (words) speak(canvas, words);
      const listeners: Record<string, (event: object) => void> = {};
      const stage = { clientWidth, dataset: {}, blur() {}, addEventListener: (name: string, run: (event: object) => void) => { listeners[name] = run; } };
      const demo = create(canvas, { value: values[0]!, calm: true, stage: stage as unknown as HTMLElement, pads: [], say: (text) => said.add(text) });
      const states = () => {
        for (const on of [true, false]) {
          demo.toggle?.(on);
          for (const value of values) {
            demo.set?.(value);
            demo.replay(false);
            for (let frames = 0; next; frames++) {
              if (frames > 2000) throw new Error('The replay does not end.');
              const frame = next;
              next = undefined;
              frame((now += STEP));
            }
          }
        }
      };
      states();
      if (!listeners.keydown) continue;
      // A figure that can be played: the same while the reader plays.
      listeners.keydown({ target: stage, code: 'ArrowRight', preventDefault() {} });
      for (const on of [true, false]) {
        demo.toggle?.(on);
        for (const value of values) demo.set?.(value);
      }
      demo.stop();
    }
  } finally {
    vi.unstubAllGlobals();
  }
  return { said, drawn, measured };
}
