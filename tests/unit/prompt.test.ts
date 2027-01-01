import { expect, test } from 'vitest';
import { replayText } from '../../src/demos/coyote-time';
import { searchText } from '../../src/demos/debounce';
import { cleanNumber, longestValue, pageValue, pageValues, promptHtml, promptText } from '../../src/lib/prompt';
import { joinName, joinUnits, lowerWords, wordWidth } from '../../src/lib/text';
import { unitNote, unitNotes } from '../../src/lib/units';

const ms = { label: 'x', min: 20, max: 250, step: 10, default: 120, unit: 'ms' } as const;
const template = 'Add **coyote time**: he can still jump for **{value}**.';

test('the page shows the unit of the file', () => {
  expect(pageValue(120, ms)).toBe('120 ms');
  expect(pageValue(30, { unit: '%' })).toBe('30%');
});
test('a distance shows its meters beside the slider and in the prompt, and they stay on one line', () => {
  expect(pageValue(20, { unit: 'meters' })).toBe('20 meters');
  expect(promptText('Focus at **{value}**.', { ...ms, unit: 'meters' }, 20)).toBe('Focus at 20 meters.');
  expect(joinUnits('like 60 meters.')).toBe('like 60\u00a0meters.');
});
test('a plain count shows only the number', () => {
  expect(pageValue(40, { unit: 'none' })).toBe('40');
  expect(pageValue(15, { unit: '°' })).toBe('15°');
  expect(pageValue(-40, { unit: 'dB' })).toBe('−40 dB');
  expect(promptText('Use **{value}** pieces.', { ...ms, unit: 'none' }, 40)).toBe('Use 40 pieces.');
});
test('a value of 1000 or more has a comma, on the page and in the copied prompt', () => {
  expect(pageValue(999, ms)).toBe('999 ms');
  expect(pageValue(1000, ms)).toBe('1,000 ms');
  expect(pageValue(1234567.5, { unit: 's' })).toBe('1,234,567.5 s');
  expect(pageValue(1200, { unit: 'none' })).toBe('1,200');
  expect(pageValue(0.0125, { unit: 's' })).toBe('0.0125 s');
  expect(promptText(template, ms, 1500)).toBe('Add coyote time: he can still jump for 1,500 ms.');
  expect(promptHtml(template, { ...ms, max: 2000, default: 1500 })).toContain('<b data-prompt-value>1,500 ms</b>');
});
test('the figures write a value of 1000 or more with a comma', () => {
  expect(searchText(1200, true)).toContain('sent 1,200 ms after');
  expect(replayText(1200, true)).toContain('A 1,200 ms window');
});
test('the values of a control go from min to max', () => {
  expect(pageValues({ min: 0, max: 20, step: 10, unit: '%' })).toEqual(['0%', '10%', '20%']);
  expect(pageValues({ min: 0.1, max: 0.4, step: 0.1, unit: 's' })).toEqual(['0.1 s', '0.2 s', '0.3 s', '0.4 s']);
});
test('the longest value of a control is the one with the most letters', () => {
  expect(longestValue({ min: 200, max: 1200, step: 200, unit: 'ms' })).toBe(1000);
  expect(longestValue({ min: -20, max: 5, step: 5, unit: 'dB' })).toBe(-20);
});
test('seconds are clean at every position of the control', () => {
  for (const step of [0.1, 0.5]) {
    for (let i = 0; i <= 100; i++) {
      const s = { ...ms, unit: 's' } as const, clean = `${i / (1 / step)} s`;
      expect(pageValue(i * step, s)).toBe(clean);
      expect(promptText('{value}', { ...ms, unit: 's' }, i * step)).toBe(clean);
    }
  }
  expect([0.1 + 0.2, 4 * 0.5].map((v) => pageValue(v, { unit: 's' }))).toEqual(['0.3 s', '2 s']);
  expect(cleanNumber(0.1 + 0.2)).toBe(0.3);
});
test('zero never has a minus', () => {
  for (const zero of [-0, -1e-9, 0.3 - 0.1 * 3]) expect(pageValue(zero, { unit: 'dB' })).toBe('0 dB');
  expect(pageValue(-3, { unit: 'dB' })).toBe('−3 dB');
});
test('units that need it are explained', () => {
  expect(unitNote).toEqual({
    ms: '1,000 ms is one second.',
    dB: '10 dB less sounds about half as loud.',
    px: 'px are pixels, the tiny dots that make up the screen.',
  });
});
test('html marks the bold words and the value', () => {
  expect(promptHtml(template, ms)).toBe('Add <b>coyote time</b>: he can still jump for <b data-prompt-value>120 ms</b>.');
});
test('in the prompt box a number and its unit stay on the same line, and the copy has a normal space', () => {
  const prompt = 'Lower it by **{value}** over 0.1 s, or **1,200 ms**.';
  expect(promptHtml(prompt, ms)).toBe('Lower it by <b data-prompt-value>120 ms</b> over 0.1\u00a0s, or <b>1,200\u00a0ms</b>.');
  expect(promptText(prompt, ms)).toBe('Lower it by 120 ms over 0.1 s, or 1,200 ms.');
});
test('html from a contributor is escaped', () => {
  expect(promptHtml('Use <script> & **"x"**')).toBe('Use &lt;script&gt; &amp; <b>&quot;x&quot;</b>');
});
test('plain text has no marks and takes the current value', () => {
  expect(promptText(template, ms, 150)).toBe('Add coyote time: he can still jump for 150 ms.');
});
test('bold text across a line break is the same in the page and in the copy', () => {
  const broken = 'Add **coyote\ntime** now.';
  expect(promptHtml(broken)).toBe('Add <b>coyote\ntime</b> now.');
  expect(promptText(broken)).toBe('Add coyote\ntime now.');
});
test('the group is in lower case, except words that are all capitals', () => {
  expect(['Game feel', 'UI', 'UI Design', '3D Models', 'Sound'].map(lowerWords)).toEqual(['game feel', 'UI', 'UI design', '3D models', 'sound']);
});
test('the title of a term is in lower case, except a single capital before a hyphen', () => {
  expect(['Coyote time', 'J-cut', 'J-Cut', 'B-roll', 'Follow-through', 'A cut'].map(lowerWords)).toEqual(['coyote time', 'J-cut', 'J-cut', 'B-roll', 'follow-through', 'a cut']);
});
test('a word that English always writes with a capital keeps it', () => {
  expect(['Dutch angle', 'Close-up'].map(lowerWords)).toEqual(['Dutch angle', 'close-up']);
});
test('a number and its unit stay on the same line', () => {
  expect(joinUnits('Ask for 120 ms.')).toBe('Ask for 120\u00a0ms.');
  expect(joinUnits('From 0.08 s to 4 px, or 18 dB')).toBe('From 0.08\u00a0s to 4\u00a0px, or 18\u00a0dB');
  expect(joinUnits('He was 40 m back, and 14 meters later')).toBe('He was 40\u00a0m back, and 14\u00a0meters later');
  expect(joinUnits('Wait 2 seconds, then 10% more')).toBe('Wait 2 seconds, then 10% more');
  expect(joinUnits('Shown 3 times slower.')).toBe('Shown 3\u00a0times slower.');
});
test('the name of a term does not break at its hyphen', () => {
  expect(joinName('Use a de-esser. De-esser settings, a well-known trap.', 'De-esser')).toBe('Use a de-\u2060esser. De-\u2060esser settings, a well-known trap.');
  expect(joinName('a **scroll-driven animation**', 'Scroll-driven animation')).toBe('a **scroll-\u2060driven animation**');
  expect(joinName('A toast, not a pop-up.', 'Toast')).toBe('A toast, not a pop-up.');
  expect(joinName('Use a C++-style cast (here).', 'C++-style (cast)'), 'symbols in a name are only letters').toBe('Use a C++-\u2060style cast (here).');
});
test('the width of a title is that of its widest word, and a hyphen ends a word', () => {
  expect(wordWidth('glassmorphism')).toBeCloseTo(7.153);
  expect(wordWidth('a glassmorphism list')).toBe(wordWidth('glassmorphism'));
  expect(wordWidth('follow-through')).toBe(wordWidth('through'));
  expect(wordWidth('café')).toBe(wordWidth('cafe'));
});

test('a unit is explained when the control has it or when a text of the page uses it', () => {
  const page = { definition: 'A word.', says: [], prompt: 'Do **this**.', watch: [], related: [] };
  expect(unitNotes(page)).toEqual([]);
  expect(unitNotes({ ...page, prompt: 'Wait for **{value}**.', control: ms })).toEqual([unitNote.ms]);
  expect(unitNotes({ ...page, prompt: 'Make it at least 2 px thick.' })).toEqual([unitNote.px]);
  expect(unitNotes({ ...page, prompt: 'Wait for **{value}**.', control: ms, adjust: ['Too big? Ask for 4 px.'] })).toEqual([unitNote.ms, unitNote.px]);
  expect(unitNotes({ ...page, watch: [{ title: 'Too soon', text: 'Under 100 ms.' }] })).toEqual([unitNote.ms]);
  expect(unitNotes({ ...page, origin: 'It took 3 seconds and 5 pxs.' }), 'only whole units').toEqual([]);
});
