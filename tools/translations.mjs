// Usage: npm run translations lists the words whose Portuguese is older than the English text, and the words without Portuguese.
// npm run translations -- --stamp <files> says that these files were checked against the English text of now: it writes their `from`.
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { textHash } from '../src/lib/from.ts';

const ENGLISH = 'src/content/terms/', PORTUGUESE = 'src/content/pt-br/terms/';
const read = (file) => parse(readFileSync(file, 'utf8'));
const ids = (folder) => globSync(`${folder}**/*.yaml`).map((file) => file.replaceAll('\\', '/').slice(folder.length, -'.yaml'.length)).sort();
const hash = (id) => textHash(read(`${ENGLISH}${id}.yaml`));

const [option, ...files] = process.argv.slice(2);
if (option === '--stamp' && files.length) {
  for (const path of files) {
    const file = path.replaceAll('\\', '/').replace(/^.*(?=src\/content\/pt-br\/terms\/)/, ''), id = file.slice(PORTUGUESE.length, -'.yaml'.length);
    if (!file.startsWith(PORTUGUESE) || !existsSync(file)) throw new Error(`${path}: is not a file of ${PORTUGUESE}`);
    if (!existsSync(`${ENGLISH}${id}.yaml`)) throw new Error(`${path}: there is no English file ${ENGLISH}${id}.yaml`);
    // In quotes, because YAML reads 12345678 and 3e912345 as numbers.
    const line = `from: "${hash(id)}"`, text = readFileSync(file, 'utf8');
    writeFileSync(file, /^from:.*$/m.test(text) ? text.replace(/^from:.*$/m, line) : `${line}\n${text}`);
    console.log(`${file}: ${line}`);
  }
} else if (option) {
  throw new Error('usage: npm run translations, or npm run translations -- --stamp <files>');
} else {
  const english = ids(ENGLISH), written = ids(PORTUGUESE);
  const old = written.filter((id) => english.includes(id) && String(read(`${PORTUGUESE}${id}.yaml`).from) !== hash(id));
  const missing = Map.groupBy(english.filter((id) => !written.includes(id)), (id) => id.split('/')[0]);
  console.log(`old: ${old.length}${old.map((id) => `\n  ${PORTUGUESE}${id}.yaml`).join('')}`);
  console.log(`missing: ${english.length - written.filter((id) => english.includes(id)).length}`);
  for (const [topic, list] of missing) console.log(`  ${topic}: ${list.map((id) => id.split('/')[1]).join(', ')}`);
}
