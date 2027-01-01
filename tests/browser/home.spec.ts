import { expect, test } from '@playwright/test';
import { lowerWords, plain } from '../../src/lib/text';
import { terms, topics } from '../unit/content';

test('starts with the topics', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('h2')).toHaveText(topics.map((t) => t.name));
  const height = page.viewportSize()!.height;
  const seen = await page.locator('h2').evaluateAll((all, h) => all.filter((e) => e.getBoundingClientRect().bottom <= h).length, height);
  expect(seen).toBeGreaterThanOrEqual(info.project.name === 'computer' ? 8 : 4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('the chosen terms are linked and open, and each topic says how many words it has', async ({ page, request }) => {
  await page.goto('/');
  const links = await page.locator('.terms a').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  const chosen = topics.flatMap(({ id, first }) => terms.filter((t) => t.id.startsWith(`${id}/`) && first.some((name) => plain(name) === plain(t.data.name))));
  expect(links.sort()).toEqual(chosen.map((t) => `/${t.id}`).sort());
  const counts = topics.map(({ id, name }) => [`/${id}`, `All ${terms.filter((t) => t.id.startsWith(`${id}/`)).length} words in ${name}`]);
  expect(await page.locator('.all').evaluateAll((all) => all.map((a) => [a.getAttribute('href'), a.textContent]))).toEqual(counts);
  for (const link of links) expect((await request.get(link!)).ok()).toBe(true);
});

test('each topic starts with its chosen names, and a name without a file has no link', async ({ page }) => {
  await page.goto('/');
  for (const [i, topic] of topics.entries()) {
    const items = page.locator('.grid > li').nth(i).locator('.terms li');
    await expect(items, topic.id).toHaveText(topic.first);
    for (const [n, name] of topic.first.entries()) {
      const hasFile = terms.some((t) => t.id.startsWith(`${topic.id}/`) && plain(t.data.name) === plain(name));
      await expect(items.nth(n).locator('a'), name).toHaveCount(hasFile ? 1 : 0);
    }
  }
});

test('screen readers hear how many results there are once typing pauses', async ({ page }) => {
  const live = page.locator('#results-live');
  const input = page.locator('#q');
  await page.clock.install({ time: 0 });
  await page.goto('/');
  await page.clock.pauseAt(60_000);
  const searches: [string, () => Promise<string>][] = [
    ['zzzz', async () => 'No match yet. Try another way to say it.'],
    [terms[0]!.data.name, async () => { const n = await page.locator('#results a').count(); return `${n} result${n === 1 ? '' : 's'}`; }],
  ];
  for (const [query, expected] of searches) {
    await input.fill(query.slice(0, -1));
    await page.clock.runFor(500);
    await input.fill(query);
    await page.clock.runFor(500);
    await expect(live, 'still typing').toBeEmpty();
    await page.clock.runFor(150);
    await expect(live).toHaveText(await expected());
  }
  await page.keyboard.press('Escape');
  await expect(live).toBeEmpty();
  await input.fill(terms[0]!.data.name);
  await page.mouse.click(5, 300); // beside the results: closes them before they are read
  await page.clock.runFor(1000);
  await expect(live).toBeEmpty();
});

test('search opens a term with the keyboard, and Escape closes it', async ({ page }) => {
  const t = terms[0]!;
  await page.goto('/');
  await page.locator('#q').fill('zzzz');
  await expect(page.locator('#results')).toHaveText('No match yet. Try another way to say it.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#results')).toBeHidden();
  await page.locator('#q').fill(t.data.name);
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText(lowerWords(t.data.name));
});
