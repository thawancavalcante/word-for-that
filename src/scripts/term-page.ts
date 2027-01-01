import { speak, translated, type Words } from '../demos/lib/language';
import type { Demo, DemoModule } from '../demos/lib/types';
import type { Language } from '../lib/language';
import { cleanNumber, pageValue } from '../lib/prompt';
import type { Control } from '../lib/schema';
import { joinName, joinUnits } from '../lib/text';
import { scriptTexts } from '../lib/texts';

const demos = import.meta.glob<DemoModule>('../demos/*.ts');
const language = document.documentElement.lang as Language, texts = scriptTexts[language];
const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector);

const copy = $<HTMLButtonElement>('#copy')!, copyLive = $('#copy-live')!; // many screen readers do not read a button again when its text changes
let timer = 0;
copy.addEventListener('click', async () => {
  const text = $('#prompt')!.textContent!.replaceAll('\u00a0', ' ').replaceAll('\u2060', ''); // joinUnits and joinName put them there for the page
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // The clipboard API is missing on plain http, for example when a phone opens the local server.
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    ok = document.execCommand('copy');
    area.remove();
    copy.focus();
  }
  copy.textContent = copyLive.textContent = ok ? texts.copied : texts.copyFailed;
  clearTimeout(timer);
  timer = window.setTimeout(() => { copy.textContent = texts.copy; copyLive.textContent = ''; }, 1600);
});

const stage = $<HTMLElement>('.stage');
if (stage) setUp(stage);

/** Reads a text to screen readers once it stops changing. The first text and repeats stay silent. */
function announcer(region: Element) {
  let last: string | undefined, timer = 0;
  return (text: string) => {
    last ??= text;
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (text !== last) region.textContent = last = text; }, 600);
  };
}

/** The controls work at once, with or without the figure, whose file can come late or never. */
function setUp(stage: HTMLElement) {
  const control: Control | null = JSON.parse(stage.dataset.control || 'null');
  const words: Words | undefined = stage.dataset.words && JSON.parse(stage.dataset.words);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const range = $<HTMLInputElement>('#value');
  const toggle = $<HTMLButtonElement>('#on');
  const panel = $<HTMLElement>('.ctl');
  const replay = $<HTMLButtonElement>('#replay');
  const status = $('#status')!, live = $('#status-live')!, name = $('h1')!.textContent!;
  const load = demos[`../demos/${stage.dataset.demo}.ts`];
  if (!load) throw new Error(`Unknown demo: ${stage.dataset.demo}`);
  let demo: Demo | undefined;

  const showValue = (value: number) => {
    if (!control || !range) return;
    range.style.setProperty('--p', `${((value - control.min) / (control.max - control.min)) * 100}%`);
    range.setAttribute('aria-valuetext', pageValue(value, control, language));
    $('.n')!.textContent = pageValue(value, control, language);
    for (const el of document.querySelectorAll('#prompt [data-prompt-value]')) el.textContent = pageValue(value, control, language);
  };
  const isOn = () => toggle?.getAttribute('aria-checked') !== 'false';
  const showOn = (on: boolean) => {
    toggle?.setAttribute('aria-checked', String(on));
    panel?.toggleAttribute('data-off', !on);
  };

  range?.addEventListener('input', () => {
    if (!isOn()) { showOn(true); demo?.toggle?.(true); }
    const value = cleanNumber(range.valueAsNumber);
    showValue(value);
    demo?.set?.(value);
  });
  toggle?.addEventListener('click', () => {
    showOn(!isOn());
    demo?.toggle?.(isOn());
  });
  replay?.addEventListener('click', () => demo?.replay(true));
  if (range) showValue(cleanNumber(range.valueAsNumber)); // it may have moved before this script came

  const start = ({ meta, create }: DemoModule) => {
    const announce = announcer(live), canvas = stage.querySelector('canvas')!;
    if (words) speak(canvas, words);
    demo = create(canvas, {
      value: range ? cleanNumber(range.valueAsNumber) : 0,
      calm,
      stage,
      pads: [...document.querySelectorAll<HTMLElement>('[data-pad]')],
      say: (english) => { const text = translated(english, words); status.textContent = joinName(joinUnits(text), name); announce(joinUnits(text)); },
    });
    if (!isOn()) demo.toggle?.(false);
    if (!calm && meta.replay && meta.autoplay !== false) {
      const once = new IntersectionObserver(([entry]) => {
        if (!entry?.isIntersecting) return;
        once.disconnect();
        if (!('playing' in stage.dataset)) demo?.replay(false);
      }, { threshold: 0.6 });
      once.observe(stage);
    }
    // Every time: after Back, the browser can restore this same document and leave it again.
    addEventListener('pagehide', () => demo?.stop());
    document.addEventListener('visibilitychange', () => { if (document.hidden) demo?.stop(); });
  };
  const fail = (error: unknown) => {
    console.error(error);
    showOn(true);
    for (const part of [stage, $<HTMLElement>('.pads'), replay, range ? null : panel]) if (part) part.hidden = true;
    toggle?.replaceWith(control?.label ?? ''); // the name of the slider, which the switch may not have
    status.textContent = live.textContent = texts.noFigure;
  };
  load().then(start).catch(fail);
}
