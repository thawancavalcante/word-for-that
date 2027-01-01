import { expect, test } from '@playwright/test';
import { lowerWords } from '../../src/lib/text';
import { terms, topics } from '../unit/content';

test('the page for a wrong address helps people go on, and fits the screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/404');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('h1')).toHaveText('There is no page here');
  await expect(page).toHaveTitle(/^There is no page here/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
  for (const { id, name } of topics) await expect(page.locator(`a[href="/${id}"]`)).toHaveText([name]);
  await expect(page.locator('.index a').last()).toBeInViewport(); // the drawing leaves room for all the topics
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  const { id, data } = terms.find((t) => t.id === 'ui/modal')!;
  await page.locator('#q').fill(data.name);
  await page.locator('#results a').first().click();
  await expect(page).toHaveURL(`/${id}`);
  await expect(page.locator('h1')).toHaveText(lowerWords(data.name));
  expect(errors).toEqual([]);
});

test('any wrong address shows this page, also one with many parts', async ({ page }) => {
  for (const path of ['/nothing-here', '/ui/nothing-here', '/a/b/c']) {
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(404);
    await expect(page.locator('h1')).toHaveText('There is no page here');
    await expect(page.locator('.index')).toHaveCSS('border-style', /solid/); // the styles are found from there too
  }
});

test('the other pages are open to search engines', async ({ page }) => {
  for (const path of ['/', '/ui', '/ui/modal']) {
    await page.goto(path);
    await expect(page.locator('meta[name=robots]'), path).toHaveCount(0);
  }
});
