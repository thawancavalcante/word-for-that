import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, test } from 'vitest';

const GOOD = readFileSync('src/content/terms/programming/idempotent.yaml', 'utf8').replace(/^related:[^]*?(?=^\S)/m, '');

/** Builds a copy of the site with one term and these files, and gives back what the build says. The copy lies inside the project, so it finds the packages. */
function build(files: Record<string, string>) {
  mkdirSync('test-results', { recursive: true });
  const root = mkdtempSync('test-results/build-');
  try {
    for (const file of ['astro.config.mjs', 'package.json', 'tsconfig.json']) copyFileSync(file, `${root}/${file}`);
    cpSync('src', `${root}/src`, { recursive: true, filter: (path) => !/src\/content\/(pt-br\/)?terms$/.test(path.replaceAll('\\', '/')) });
    for (const [file, text] of Object.entries({ 'terms/programming/idempotent.yaml': GOOD, ...files })) {
      mkdirSync(dirname(`${root}/src/content/${file}`), { recursive: true });
      writeFileSync(`${root}/src/content/${file}`, text);
    }
    const { status, stdout, stderr } = spawnSync(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build'], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production', ASTRO_TELEMETRY_DISABLED: '1' } });
    return { stopped: status !== 0, says: `${stdout}${stderr}`.replace(/\x1b\[\d+m/g, '') };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('a site of one term with only text builds', () => {
  const { stopped, says } = build({});
  expect(stopped, says).toBe(false);
}, 60_000);

const topics = readFileSync('src/content/topics.yaml', 'utf8');
test.each([
  ['a word in Portuguese without its English file', { 'pt-br/terms/ui/toast.yaml': 'definition: Um aviso.\nsays: [Um, Dois]\nprompt: Crie um **toast**.\nwatch: [{ title: Um, text: Dois }]\n' }, ['pt-br/terms/ui/toast.yaml: there is no English file']],
  ['a word in Portuguese with an unknown field', { 'pt-br/terms/programming/idempotent.yaml': 'definitoin: Um aviso.\n' }, ['programming/idempotent', 'definitoin']],
  ['a term without a definition', { 'terms/ui/toast.yaml': GOOD.replace(/^definition: .*\n/m, '') }, ['ui/toast', 'definition']],
  ['a topic without its line', { 'topics.yaml': topics.replace(/^  line: .*\n/m, '') }, ['topics', 'line']],
  ['two topics with the same id', { 'topics.yaml': topics.replace(/^- id: .*$/gm, '- id: ui') }, ['duplicate', 'ui']],
  ['a folder that is no topic, and a file that is not read', { 'terms/games/toast.yaml': GOOD, 'terms/ui/notes.txt': '' }, ['the folder "games" is not a topic', 'notes.txt: the name must end in .yaml']],
])('the build stops for %s', (_, files, words) => {
  const { stopped, says } = build(files);
  expect(stopped, says).toBe(true);
  for (const word of words) expect(says.toLowerCase()).toContain(word.toLowerCase());
}, 60_000);
