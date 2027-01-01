import { speak } from '../demos/lib/language';
import type { DemoModule } from '../demos/lib/types';

const demos = import.meta.glob<DemoModule>('../demos/*.ts');
const modules = new Map<string, DemoModule>();
const waiting = new Set(document.querySelectorAll<HTMLElement>('[data-demo]'));

async function load({ dataset: { demo } }: HTMLElement) {
  const get = demos[`../demos/${demo}.ts`];
  if (!get) throw new Error(`Unknown demo: ${demo}`);
  const module = await get().catch(() => undefined); // a card whose figure does not load stays without a picture
  if (module) modules.set(demo!, module);
}

/** Each demo draws its own still. The pictures are decoration: nothing here plays, speaks or takes input. */
function draw(stage: HTMLElement) {
  const module = modules.get(stage.dataset.demo!);
  if (!module || !waiting.delete(stage)) return;
  near.unobserve(stage);
  const canvas = stage.querySelector('canvas')!;
  if (stage.dataset.words) speak(canvas, JSON.parse(stage.dataset.words));
  module.create(canvas, { value: Number(stage.dataset.value ?? 0), calm: true, stage, pads: [], say() {} });
}

// One screen ahead, so a picture is ready before it is seen.
const near = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    const stage = target as HTMLElement;
    if (isIntersecting) load(stage).then(() => draw(stage));
  }
}, { rootMargin: '100% 0px' });
waiting.forEach((stage) => near.observe(stage));

// Printing draws the rest and cannot wait for a download, so the other modules arrive once the page has loaded.
addEventListener('load', () => waiting.forEach(load));
addEventListener('beforeprint', () => waiting.forEach(draw));
