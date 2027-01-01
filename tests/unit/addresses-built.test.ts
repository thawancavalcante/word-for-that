import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { SITE_URL } from '../../src/config';
import { pageAddress, shareImage } from '../../src/lib/address';
import { terms, topics, translations } from './content';

let root = '';
/** The HTML of every page, by its file: `/ui/modal.html`. */
const pages = new Map<string, string>();
const LOST = ['/404.html', '/pt-br/404.html']; // the pages for a wrong address have no address of their own

// One build of the whole site for all the tests of this file, in a copy inside the project, so it finds the packages.
beforeAll(() => {
  mkdirSync('test-results', { recursive: true });
  root = mkdtempSync('test-results/addresses-');
  for (const file of ['astro.config.mjs', 'package.json', 'tsconfig.json']) copyFileSync(file, `${root}/${file}`);
  for (const folder of ['src', 'public']) cpSync(folder, `${root}/${folder}`, { recursive: true });
  const { status, stdout, stderr } = spawnSync(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build'], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production', ASTRO_TELEMETRY_DISABLED: '1' } });
  expect(status, `${stdout}${stderr}`).toBe(0);
  for (const file of globSync('**/*.html', { cwd: `${root}/dist` })) pages.set(`/${file.replaceAll('\\', '/')}`, readFileSync(`${root}/dist/${file}`, 'utf8'));
}, 120_000);
afterAll(() => rmSync(root, { recursive: true, force: true }));

const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m[1]!);
/** The file that answers at an address of the site, as Cloudflare finds it. */
const fileOf = (path: string) => (path === '/' ? '/index.html' : /\.\w+$/.test(path) ? path : `${path}.html`);

test('each page is one file with the name of its address', () => {
  const expected = ['/index.html', ...LOST, ...topics.map(({ id }) => `/${id}.html`), ...terms.map(({ id }) => `/${id}.html`)];
  const portuguese = ['', ...new Set(translations.map(({ id }) => `/${id.split('/')[0]}`)), ...translations.map(({ id }) => `/${id}`)].map((path) => `/pt-br${path}.html`);
  expect([...pages.keys()].sort()).toEqual([...expected, ...portuguese].sort());
});

test('each page says its one address, except the page for a wrong address', () => {
  for (const [file, html] of pages) expect(all(html, /<link rel="canonical" href="([^"]*)"/g), file).toEqual(LOST.includes(file) ? [] : [pageAddress(file)]);
});

test('each page says how it looks when its link is shared, except the page for a wrong address', () => {
  for (const [file, html] of pages) {
    const tag = (name: string) => all(html, new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`, 'g'));
    if (LOST.includes(file)) {
      expect(html).not.toMatch(/"(?:og|twitter):/);
      continue;
    }
    for (const name of ['og:title', 'og:description', 'og:image:alt']) expect(tag(name), `${file} ${name}`).toEqual([expect.stringMatching(/\S/)]);
    expect(tag('og:url'), file).toEqual([pageAddress(file)]);
    expect(tag('og:image'), file).toEqual([shareImage(file)]);
    expect(tag('twitter:card'), file).toEqual(['summary_large_image']);
  }
});

test('each page tells search engines what it is, with addresses that exist', () => {
  const kinds = (file: string) => {
    const parts = file.replace(/^\/pt-br(?=[/.])/, '').split('/').length;
    return LOST.includes(file) ? [] : file === '/index.html' || file === '/pt-br.html' ? ['WebSite', 'DefinedTermSet'] : parts === 2 ? ['BreadcrumbList'] : ['DefinedTerm', 'BreadcrumbList'];
  };
  for (const [file, html] of pages) {
    const data = all(html, /<script type="application\/ld\+json">(.*?)<\/script>/gs).map((text) => JSON.parse(text));
    expect(data.map((x) => x['@type']), file).toEqual(kinds(file));
    const steps = data.flatMap((x) => x.itemListElement ?? []);
    for (const { item } of steps) expect(pages.has(fileOf(item.slice(SITE_URL.length) || '/')), `${file}: ${item}`).toBe(true);
    if (steps.length) expect(steps.at(-1).item, file).toBe(pageAddress(file));
  }
});

test('the sitemap has every page with an address once, and nothing else', () => {
  const addresses = all(readFileSync(`${root}/dist/sitemap.xml`, 'utf8'), /<loc>([^<]*)<\/loc>/g);
  expect(addresses.sort()).toEqual([...pages.keys()].filter((file) => !LOST.includes(file)).map(pageAddress).sort());
  for (const address of addresses) expect(pages.has(fileOf(address.slice(SITE_URL.length))), address).toBe(true);
});

test('every link inside the site leads to a file, with no redirect on the way', () => {
  const broken = new Set<string>();
  for (const [file, html] of pages) {
    for (const link of all(html, /\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      const path = link.replace(/[?#].*$/, '');
      if (/.\/$|\.html$/.test(path) || !existsSync(`${root}/dist${fileOf(path)}`)) broken.add(`${file}: ${link}`);
    }
  }
  expect([...broken]).toEqual([]);
});

test('a page says its language, and the pages that exist in both lead to each other, for people and for search engines', () => {
  const topicsPt = new Set(translations.map(({ id }) => id.split('/')[0]));
  const both = ['', ...topicsPt, ...translations.map(({ id }) => id)].map((id) => `/${id}`.replace(/\/$/, ''));
  for (const [file, html] of pages) {
    const portuguese = /^\/pt-br[/.]/.test(file), path = pageAddress(file).slice(SITE_URL.length).replace(/^\/pt-br(?=\/|$)/, '').replace(/\/$/, '');
    expect(all(html, /<html lang="([^"]*)"/g), file).toEqual([portuguese ? 'pt-BR' : 'en']);
    const has = !LOST.includes(file) && both.includes(path);
    const [en, pt] = [pageAddress(path || '/'), pageAddress(`/pt-br${path}`)];
    expect([...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => [m[1], m[2]]), file).toEqual(has ? [['en', en], ['pt-BR', pt], ['x-default', en]] : []);
    expect(all(html.match(/<header[^]*<\/header>/)![0], /href="([^"]*)" lang=/g), file).toEqual(!has ? [] : [portuguese ? path || '/' : `/pt-br${path}`]);
  }
});

test('on a page in Portuguese, a link to a page in English says so', () => {
  for (const [file, html] of pages) {
    if (!/^\/pt-br[/.]/.test(file)) continue;
    for (const tag of html.match(/<a [^>]*href="\/[^>]*>/g)!) expect(/href="\/pt-br["/#]/.test(tag), `${file}: ${tag}`).toBe(!tag.includes('hreflang="en"'));
  }
});
