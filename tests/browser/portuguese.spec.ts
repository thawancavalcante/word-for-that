import { expect, test } from '@playwright/test';

test('a word page in Portuguese speaks Portuguese, also after the slider moves and in the copied prompt', async ({ page }) => {
  await page.goto('/pt-br/game-dev/invincibility-frames');
  await expect(page.locator('#status')).toContainText('1.000\u00a0ms');
  await page.locator('#value').focus();
  await page.keyboard.press('End');
  await expect(page.locator('.n')).toHaveText('1.500 ms');
  await expect(page.locator('#value')).toHaveAttribute('aria-valuetext', '1.500 ms');
  await page.locator('#copy').click();
  await expect(page.locator('#copy')).toHaveText('Copiado');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('1.500 ms');
});

test('the search in Portuguese finds a phrase, and marks a word that is in English', async ({ page }) => {
  // Every word may have its translation, so the page gets a list where "Toast" has none.
  await page.route('**/pt-br/search.json', async (route) => {
    const response = await route.fetch();
    const list = (await response.json()) as { name: string }[];
    await route.fulfill({ response, json: list.map((t) => (t.name === 'Toast' ? { ...t, definition: '', href: '/ui/toast', names: ['Toast'], phrases: [], foreign: true } : t)) });
  });
  await page.goto('/pt-br');
  await page.locator('#q').fill('pulo injusto');
  await expect(page.locator('#results a').first()).toHaveAttribute('href', '/pt-br/game-dev/coyote-time');
  await page.locator('#q').fill('toast');
  await expect(page.locator('#results a').first()).toHaveAttribute('hreflang', 'en');
  await expect(page.locator('#results a').first()).toContainText('Em inglês.');
});

test('the link in the header goes to the same page in the other language, and back, and fits', async ({ page }) => {
  await page.goto('/game-dev/coyote-time');
  await page.getByRole('link', { name: 'Português' }).click();
  await expect(page).toHaveURL(/\/pt-br\/game-dev\/coyote-time$/);
  for (const pads of await page.locator('.pads button, .top a').all()) expect(await pads.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/127[^/]*\/game-dev\/coyote-time$/);
});

test('a wrong address in Portuguese has its page in Portuguese', async ({ page }) => {
  await page.goto('/pt-br/404');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('h1')).toHaveText('Não há página aqui');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('.index a').last()).toBeInViewport();
  await expect(page.locator('.index a').first()).toHaveAttribute('href', '/pt-br/game-dev');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
