import type { Language } from './language';
import type { Control } from './schema';
import { joinUnits } from './text';

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Decimal steps add up to numbers like 0.30000000000000004. This gives back 0.3. Adding 0 turns -0 into 0. */
export const cleanNumber = (value: number) => Number(value.toFixed(6)) + 0;

/** The value beside the control, inside the prompt and in the figures: "120 ms", "1,200 ms", "0.3 s", "−40 dB", "30%", "15°", or only "40" for a plain count. In Portuguese: "1.200 ms", "0,3 s". */
export function pageValue(value: number, control: Pick<Control, 'unit'>, language: Language = 'en') {
  const number = cleanNumber(value).toLocaleString(language === 'en' ? 'en-US' : language, { maximumFractionDigits: 6 }).replace('-', '−');
  if (control.unit === 'none') return number;
  if (control.unit === 'meters' && language === 'pt-BR') return `${number} metros`;
  return control.unit === '%' || control.unit === '°' ? `${number}${control.unit}` : `${number} ${control.unit}`;
}

type Range = Pick<Control, 'min' | 'max' | 'step' | 'unit'>;
const steps = ({ min, max, step }: Range) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);

/** Every value the page can show beside the control, from min to max. */
export const pageValues = (control: Range, language: Language = 'en') => steps(control).map((value) => pageValue(value, control, language));

/** The value with the most letters on the page. */
export const longestValue = (control: Range) =>
  steps(control).reduce((longest, value) => (pageValue(value, control).length > pageValue(longest, control).length ? value : longest));

const BOLD = /\*\*([\s\S]+?)\*\*/g; // may span a line break

/** `**bold**` becomes <b>, and the value gets data-prompt-value so the page can change it. The spaces of joinUnits must not reach the copied text. */
export function promptHtml(prompt: string, control?: Control, language: Language = 'en') {
  const html = joinUnits(escape(prompt)).replace(BOLD, '<b>$1</b>');
  if (!control) return html;
  const value = pageValue(control.default, control, language);
  return html
    .replaceAll('<b>{value}</b>', '{value}')
    .replaceAll('{value}', `<b data-prompt-value>${value}</b>`);
}

export function promptText(prompt: string, control?: Control, value = control?.default ?? 0) {
  const text = prompt.replace(BOLD, '$1');
  return control ? text.replaceAll('{value}', pageValue(value, control)) : text;
}
