import type { Language } from './language';
import { drawingTexts } from './texts';

const drawings = import.meta.glob<string>('../drawings/*.svg', { eager: true, query: '?raw', import: 'default' });

/** The SVG of a topic, by its file name. */
export function drawing(file: string, language: Language = 'en') {
  const svg = drawings[`../drawings/${file}`];
  if (!svg) throw new Error(`src/content/topics.yaml: drawing: "${file}" is not in src/drawings`);
  return svg.replace(/(<text[^>]*>)([^<]*)/g, (all, tag, text) => tag + (drawingTexts[language]?.[text] ?? text));
}
