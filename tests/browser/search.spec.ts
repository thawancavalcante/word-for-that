import { expect, test, type Page } from '@playwright/test';
import { searchTerms } from '../../src/lib/search';
import { terms, topics } from '../unit/content';

const FILE = '**/search.json';
/** Every request for the words of the search, from now on. */
const asked = (page: Page) => {
  const list: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('/search.json')) list.push(r.url()); });
  return list;
};

test('the words of the search are one file, and no page carries them', async ({ request }) => {
  const all = searchTerms(terms.map(({ id, data }) => ({ href: `/${id}`, topic: topics.find((t) => t.id === id.split('/')[0])!, data })));
  const byHref = (a: { href: string }, b: { href: string }) => a.href.localeCompare(b.href);
  expect((await (await request.get('/search.json')).json()).sort(byHref)).toEqual(all.sort(byHref));
  const other = terms.find(({ id }) => id === 'sound/reverb')!.data.says[0]!;
  for (const path of ['/', '/programming', '/programming/debounce']) expect((await (await request.get(path)).text()).includes(other), path).toBe(false);
});

test('a page asks for the words once, when the search is about to be used', async ({ page }) => {
  const requests = asked(page);
  await page.goto('/programming/debounce', { waitUntil: 'networkidle' });
  expect(requests).toEqual([]);
  await page.locator('#q').focus();
  await expect.poll(() => requests.length).toBe(1);
  await page.locator('#q').pressSequentially('charged twice');
  await expect(page.locator('#results a').first()).toHaveAttribute('href', '/programming/idempotent');
  expect(requests).toHaveLength(1);
});

test('what is typed while the words load gets its results when they come, also after Enter', async ({ page }) => {
  let send = () => {};
  const late = new Promise<void>((done) => { send = done; });
  await page.route(FILE, async (route) => { await late; await route.continue(); });
  await page.goto('/programming/debounce');
  const results = page.locator('#results');
  await page.locator('#q').pressSequentially('charged twi');
  await expect(results).toHaveText('Loading the words…');
  await page.locator('#copy').click(); // the page works meanwhile
  await expect(page.locator('#copy')).toHaveText('Copied');
  await expect(results).toBeHidden();
  await page.locator('#q').fill('charged twice');
  await page.keyboard.press('Enter');
  await expect(results).toHaveText('Loading the words…');
  send();
  await expect(page).toHaveURL(/\/programming\/idempotent$/);
});

test('the words that come after the results were closed do not open them', async ({ page }) => {
  let send = () => {};
  const late = new Promise<void>((done) => { send = done; });
  await page.route(FILE, async (route) => { await late; await route.continue(); });
  await page.goto('/');
  await page.locator('#q').fill('charged twice');
  await page.mouse.click(5, 300);
  const done = page.waitForResponse(FILE);
  send();
  await (await done).finished();
  await page.waitForTimeout(100);
  await expect(page.locator('#results')).toBeHidden();
  await page.locator('#q').focus();
  await expect(page.locator('#results a').first()).toBeVisible();
});

test('when the words do not load, the search says so and the next letter tries again', async ({ page }) => {
  const message = 'The search did not load. Check your connection, then type again.';
  for (const fail of ['abort', 'status'] as const) {
    await page.unrouteAll();
    await page.route(FILE, (route) => (fail === 'abort' ? route.abort() : route.fulfill({ status: 404, body: 'x' })));
    await page.goto('/');
    await page.locator('#q').fill('charged twic');
    await expect(page.locator('#results')).toHaveText(message);
    await expect(page.locator('#results-live')).toHaveText(message);
  }
  await page.unrouteAll();
  let send = () => {};
  const late = new Promise<void>((done) => { send = done; });
  await page.route(FILE, async (route) => { await late; await route.continue(); });
  await page.locator('#q').press('e');
  await expect(page.locator('#results'), 'no failure while it tries again').toHaveText('Loading the words…');
  send();
  await expect(page.locator('#results a').first()).toHaveAttribute('href', '/programming/idempotent');
});

test('a field that has the focus before the script comes is ready too', async ({ page }) => {
  let send = () => {};
  const late = new Promise<void>((done) => { send = done; });
  await page.route('**/_astro/*.js', async (route) => { await late; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('#q').fill('charged twice');
  send();
  await expect(page.locator('#results a').first()).toHaveAttribute('href', '/programming/idempotent');
});

test('HTML in a term file is only text in the results', async ({ page }) => {
  const html = '<img src=x onerror="window.ran = true"></script>';
  await page.route(FILE, (route) => route.fulfill({ json: [{ name: `Zebra ${html}`, topic: html, definition: html, href: '/', names: ['zebra'], phrases: [] }] }));
  await page.goto('/');
  await page.locator('#q').fill('zebra');
  await expect(page.locator('#results b')).toHaveText(`Zebra ${html}`);
  await expect(page.locator('#results img')).toHaveCount(0);
  expect(await page.evaluate(() => 'ran' in window)).toBe(false);
});
