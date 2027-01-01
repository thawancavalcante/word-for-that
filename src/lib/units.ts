import type { Language } from './language';
import type { Control, TermData } from './schema';

/** What a unit is, in one line under the figure. Units that need no explanation are left out. */
export const unitNote: Partial<Record<Control['unit'], string>> = {
  ms: '1,000 ms is one second.',
  dB: '10 dB less sounds about half as loud.',
  px: 'px are pixels, the tiny dots that make up the screen.',
};

const notes: Record<Language, typeof unitNote> = {
  en: unitNote,
  'pt-BR': {
    ms: '1.000 ms são um segundo.',
    dB: 'Com 10 dB a menos, o som parece ter metade do volume.',
    px: 'px são pixels, os pontinhos que formam a tela.',
  },
};

type Texts = Pick<TermData, 'definition' | 'says' | 'prompt' | 'control' | 'adjust' | 'watch' | 'origin'> & { related: { text: string }[] }; // related: as the page shows it, see seeAlso

/** The notes that a page needs: for the unit of its control, and for each unit after a number in its texts. */
export function unitNotes({ definition, says, prompt, control, adjust = [], watch, origin = '', related }: Texts, language: Language = 'en') {
  const texts = [definition, ...says, prompt, ...adjust, ...watch.flatMap((w) => [w.title, w.text]), origin, ...related.map((r) => r.text)].join('\n');
  return Object.entries(notes[language]).filter(([unit]) => control?.unit === unit || new RegExp(`\\d ${unit}\\b`).test(texts)).map(([, note]) => note);
}
