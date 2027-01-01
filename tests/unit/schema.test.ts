import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkContent, checkFiles } from '../../src/lib/check';
import { termSchema, topicSchema } from '../../src/lib/schema';

const text = {
  name: 'Jump buffering',
  kind: 'noun',
  definition: 'A jump pressed just before landing still counts.',
  says: ['The game ignores my button.', 'I pressed it and nothing happened.'],
  prompt: 'Add **jump buffering**.',
  watch: [{ title: 'Too long', text: 'He jumps when nobody asked.' }],
};
const control = { label: 'Buffer', min: 0, max: 200, step: 10, default: 100, unit: 'ms' };
const full = { ...text, prompt: 'Keep the press for **{value}**.', control, demo: 'debounce' };
const problems = (data: unknown) => {
  const r = termSchema.safeParse(data);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('term file', () => {
  test('text only is valid', () => expect(problems(text)).toEqual([]));
  test('control with demo is valid', () => expect(problems(full)).toEqual([]));
  test('a control can be a plain count', () => expect(problems({ ...full, control: { ...control, unit: 'none' } })).toEqual([]));
  test('a control can have decimal steps', () => expect(problems({ ...full, control: { ...control, min: 0.1, max: 2, step: 0.1, default: 0.3, unit: 's' } })).toEqual([]));
  test('demo without control is valid', () => expect(problems({ ...text, demo: 'debounce' })).toEqual([]));

  test.each([
    ['missing definition', { ...text, definition: undefined }, 'definition'],
    ['unknown field', { ...text, defnition: 'x' }, 'defnition'],
    ['{value} without control', { ...text, prompt: 'Wait {value}.' }, 'prompt: uses {value}'],
    ['control without {value}', { ...full, prompt: 'Wait.' }, 'prompt: must contain {value}'],
    ['control without demo', { ...full, demo: undefined }, 'control: needs a demo'],
    ['demo and code', { ...text, demo: 'debounce', code: { without: 'a', with: 'b' } }, 'code: cannot be used'],
    ['half a code example', { ...text, code: { without: 'a' } }, 'code.with'],
    ['open bold', { ...text, prompt: 'Add **jump buffering.' }, 'prompt: has bold marks (two asterisks) that are never closed'],
    ['one phrase', { ...text, says: ['One.'] }, 'says'],
    ['six phrases', { ...text, says: Array(6).fill('One.') }, 'says'],
    ['name inside a phrase', { ...text, says: ['No jump-buffering here.', 'Two.'] }, 'says.0: contains "jump buffering"'],
    ['name starting a longer word', { ...text, name: 'Jump cut', says: ['Too many jump cuts.', 'Two.'] }, 'says.0: contains "jump cut"'],
    ['name with a word ending', { ...text, name: 'Debounce', says: ['It is not debounced.', 'Two.'] }, 'says.0: contains "debounce"'],
    ['three adjust lines', { ...text, adjust: ['a', 'b', 'c'] }, 'adjust'],
    ['default out of range', { ...full, control: { ...control, default: 300 } }, 'control.default'],
    ['default off step', { ...full, control: { ...control, default: 105 } }, 'control.step'],
    ['min not below max', { ...full, control: { ...control, min: 200, max: 200, default: 200 } }, 'control.max'],
    ['max off step', { ...full, control: { ...control, max: 205 } }, 'control.step'],
    ['source is not a link', { ...text, sources: ['my head'] }, 'sources.0'],
    ['source is a script link', { ...text, sources: ['javascript:alert(1)'] }, 'sources.0'],
    ['source is an http link', { ...text, sources: ['http://example.com'] }, 'sources.0: must be a link that starts with https://'],
  ])('%s is rejected', (_, data, expected) => expect(problems(data).join('\n')).toContain(expected));

  test.each([
    ['name', { ...text, name: 'Jump **buffering**' }],
    ['aliases.0', { ...text, aliases: ['**early** jump'] }],
    ['definition', { ...text, definition: 'Waits {value} before landing.' }],
    ['says.1', { ...text, says: ['One.', 'It is **late**.'] }],
    ['search.0', { ...text, search: ['wait {value}'] }],
    ['adjust.0', { ...text, adjust: ['Too long? Ask for {value}.'] }],
    ['watch.0.title', { ...text, watch: [{ title: '**Too long**', text: 'x' }] }],
    ['watch.0.text', { ...text, watch: [{ title: 'x', text: 'More than {value}.' }] }],
    ['origin', { ...text, origin: 'From **old** games.' }],
    ['related.0.name', { ...text, related: [{ name: '**Coyote time**', text: 'x' }] }],
    ['related.0.text', { ...text, related: [{ name: 'x', text: 'Lasts {value}.' }] }],
    ['control.label', { ...full, control: { ...control, label: '**Buffer**' } }],
  ])('bold text or {value} in %s is rejected', (path, data) =>
    expect(problems(data)).toEqual([`${path}: cannot use bold marks (two asterisks) or {value}, because only the prompt can have bold text and the value`]));
  test('code can use ** and {value}', () => expect(problems({ ...text, code: { without: 'a ** b', with: '<p>{value}</p>' } })).toEqual([]));
});

const topics = [{ id: 'game-dev', name: 'Game dev', line: 'x', drawing: 'game-dev.svg', first: ['Coyote time'], sections: [{ name: 'Movement', terms: ['Coyote time', 'Dash', 'Jump buffering'] }], order: 0 }];

test('bold text in a topic is rejected', () => {
  expect(topicSchema.safeParse(topics[0]).success).toBe(true);
  for (const bad of [{ name: '**Game** dev' }, { line: 'Up to {value}' }, { first: ['**Coyote time**'] }, { sections: [{ name: 'Movement', terms: ['**Dash**'] }] }]) {
    expect(topicSchema.safeParse({ ...topics[0], ...bad }).success).toBe(false);
  }
});

test('a file that does not end in .yaml is named, wherever it is', () => {
  const folder = mkdtempSync(join(tmpdir(), 'terms-'));
  try {
    mkdirSync(join(folder, 'sound'));
    for (const name of ['good.yaml', 'sound/good.yaml']) writeFileSync(join(folder, name), '');
    expect(checkFiles(folder)).toEqual([]);
    for (const name of ['.DS_Store', 'sound/.DS_Store']) writeFileSync(join(folder, name), '');
    expect(checkFiles(folder), 'names that start with a dot are ignored').toEqual([]);
    for (const name of ['notes.txt', 'sound/foley.yml']) writeFileSync(join(folder, name), '');
    const root = folder.replaceAll('\\', '/');
    expect(checkFiles(folder).sort()).toEqual([
      `${root}/notes.txt: the name must end in .yaml, or the file is not read`,
      `${root}/sound/foley.yml: the name must end in .yaml, or the file is not read`,
    ]);
  } finally {
    rmSync(folder, { recursive: true });
  }
});

describe('rules between files', () => {
  const data = termSchema.parse({ ...text, adjust: ['Too long? Ask for less.'] });
  const errors = (id: string, d = data) => checkContent(topics, [{ id, data: d }], ['debounce']).errors.join('\n');

  test('a good file passes', () => expect(errors('game-dev/jump-buffering')).toBe(''));
  test('unknown topic folder', () => expect(errors('games/jump-buffering')).toContain('src/content/terms/games/jump-buffering.yaml: the folder "games" is not a topic'));
  test('bad slug', () => expect(errors('game-dev/Jump Buffering')).toContain('the path must be'));
  test('unknown demo', () => expect(errors('game-dev/jump-buffering', { ...data, demo: 'nope' })).toContain('demo: "nope" does not exist'));
  test('same name twice', () => {
    const r = checkContent(topics, [{ id: 'game-dev/a', data }, { id: 'game-dev/b', data }], []);
    expect(r.errors.join()).toContain('already used by src/content/terms/game-dev/a.yaml');
  });
  test('same name written with and without a hyphen', () => {
    const files = [{ id: 'game-dev/a', data: { ...data, name: 'J-cut' } }, { id: 'game-dev/b', data: { ...data, name: 'J cut' } }];
    expect(checkContent(topics, files, []).errors.join()).toContain('already used by src/content/terms/game-dev/a.yaml');
  });
  test.each([
    ['a name listed twice', { sections: [{ name: 'Movement', terms: ['Coyote time', 'J-cut'] }, { name: 'Hits', terms: ['J cut'] }] }, 'src/content/topics.yaml: game-dev: sections: "J cut" is listed twice'],
    ['a first name that no section has', { first: ['Coyote time', 'Hit stop'] }, 'src/content/topics.yaml: game-dev: first: "Hit stop" is in no section'],
  ])('%s', (_, bad, message) => expect(checkContent([{ ...topics[0]!, ...bad }], [], []).errors).toEqual([message]));
  test('a section name that the page would use twice', () => {
    const errors = (...names: string[]) => checkContent([{ ...topics[0]!, sections: names.map((name, i) => ({ name, terms: i ? [`Word ${i}`] : ['Coyote time'] })) }], [], []).errors;
    expect(errors('Movement', 'Hits')).toEqual([]);
    expect(errors('Hit-stop', 'Hit stop')).toEqual(['src/content/topics.yaml: game-dev: sections: two sections are called "Hit stop"']);
    expect(errors('Movement', 'More')).toEqual(['src/content/topics.yaml: game-dev: sections: "More" is taken, the page uses it for the terms that are in no section']);
  });
  test('"See also" needs a text only for a name without a page, and says when there is no page', () => {
    const other = { id: 'game-dev/b', data: { ...data, name: 'Dash', aliases: ['dodge'] } };
    const check = (related: typeof data.related) => checkContent(topics, [{ id: 'game-dev/a', data: { ...data, related } }, other], []);
    const at = 'src/content/terms/game-dev/a.yaml: related.0';
    expect(check([{ name: 'Dodge' }])).toEqual({ errors: [], warnings: [] });
    expect(check([{ name: 'Dash', text: 'x' }])).toEqual({ errors: [], warnings: [`${at}.text: not shown, because "Dash" has a page with its own definition`] });
    expect(check([{ name: 'Dahs', text: 'x' }])).toEqual({ errors: [], warnings: [`${at}.name: "Dahs" has no page, so it shows without a link. Check the spelling if it should have one`] });
    expect(check([{ name: 'Dahs' }]).errors).toEqual([`${at}.text: missing, and "Dahs" has no page to take a definition from`]);
  });
  test.each([
    ['adjust.1', '1200', { adjust: ['Too long? Ask for less.', 'Too short? Ask for more, like 1200 ms.'] }],
    ['watch.0.text', '1200', { watch: [{ title: 'x', text: 'It moves 1200px.' }] }],
    ['definition', '1200.5', { definition: 'A wait of 1200.5 s.' }],
    ['prompt', '1200', { prompt: 'Wait 1200 ms.' }],
  ])('a number of 1000 or more without a comma in %s', (field, number, bad) =>
    expect(errors('game-dev/a', { ...data, ...bad })).toBe(`src/content/terms/game-dev/a.yaml: ${field}: "${number}" needs a comma: ${number.replace('1', '1,')}`));
  test('the same in a topic', () =>
    expect(checkContent([{ ...topics[0]!, line: 'Up to 1200 ms' }], [], []).errors).toEqual(['src/content/topics.yaml: game-dev: line: "1200" needs a comma: 1,200']));
  test.each(['1200 ms', '1200ms', '1200.5 s', '12000 px', '1500%', '1000 dB', 'from 1000 to 2,000 ms', '1000-2000 ms', '1000 – 2,000 ms', '**1200** ms', '**1200 ms**', 'max 1200 ms', 'a box 1200 px wide', 'Relax 1500 ms'])('"%s" needs a comma', (text) =>
    expect(errors('game-dev/a', { ...data, prompt: text })).toContain('prompt: "1'));
  test.each(['1,200 ms', '900 ms', '0.1234 s', 'from 1,000 to 2,000 ms', '**1,200** ms', '1/1000 s', '1920x1080 px', '1920 x 1080 px', '1920×1080 px', 'the 1990s', 'the 1960 film', 'from 1990 to 2001', 'in 2001: 10 s'])('"%s" needs no comma', (text) =>
    expect(errors('game-dev/a', { ...data, prompt: text })).toBe(''));
  test.each([
    ['prompt', { prompt: 'Keep it for 10\u00a0s.' }],
    ['adjust.0', { adjust: ['Ask for 40\u00a0ms.'] }],
    ['search.0', { search: ['two\u00a0words'] }],
  ])('a non-breaking space in %s', (field, bad) =>
    expect(errors('game-dev/a', { ...data, ...bad })).toBe(`src/content/terms/game-dev/a.yaml: ${field}: has a non-breaking space (U+00A0). Type a normal space: the page keeps a number and its unit together`));
  test('a reader sees "gray", but can search for "grey"', () => {
    expect(errors('game-dev/a', { ...data, adjust: ['Looks Grey? Ask for less.'] })).toBe('src/content/terms/game-dev/a.yaml: adjust.0: write "gray", not "Grey"');
    expect(errors('game-dev/a', { ...data, aliases: ['greyboxing'], search: ['grey boxes'] })).toBe('');
  });
  test('code, links and search words stay as they are', () =>
    expect(errors('game-dev/a', { ...data, search: ['wait 1000 ms'], sources: ['https://x.y/1200%20ms'], code: { without: 'width: 1200px', with: 'width: 1300px' } })).toBe(''));
  test('a file whose name is in no section only warns', () => {
    const r = checkContent(topics, [{ id: 'game-dev/a', data: { ...data, name: 'Jump bufering' } }], []);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual(['src/content/terms/game-dev/a.yaml: name: "Jump bufering" is in no section of src/content/topics.yaml, so it shows under "More"']);
  });
  test('missing adjust only warns', () => {
    const r = checkContent(topics, [{ id: 'game-dev/a', data: { ...data, adjust: undefined } }], []);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toHaveLength(1);
  });
});
