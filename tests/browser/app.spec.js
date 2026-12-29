// The teachers' app (admin.html) as a new teacher first sees it: the set-up screen.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  return errors;
}

test('opens on the set-up screen with the Insinya name', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('admin.html');
  await expect(page.getByRole('heading', { name: 'Set up Insinya' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Insinya' }).first()).toBeVisible();
  await expect(page.getByText('Nobody else can see them, including the developer.')).toBeVisible();
  expect(errors, 'no script errors').toEqual([]);
});

test('fits the screen without sideways scrolling', async ({ page }) => {
  await page.goto('admin.html');
  await expect(page.getByRole('heading', { name: 'Set up Insinya' })).toBeVisible();
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width + 1);
});

test('has no serious accessibility problems', async ({ page }) => {
  await page.goto('admin.html');
  await expect(page.getByRole('heading', { name: 'Set up Insinya' })).toBeVisible();
  const r = await new AxeBuilder({ page }).analyze();
  const bad = r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map(v => v.id + ': ' + v.help + ' (' + v.nodes.length + ')')).toEqual([]);
});

test('carries its licence notice and source link', async ({ request }) => {
  const html = await (await request.get('admin.html')).text();
  expect(html.startsWith('<!DOCTYPE html>\n<!--\n  Insinya: a class record you can trust.')).toBe(true);
  expect(html).toContain('SPDX-License-Identifier: AGPL-3.0-or-later');
  expect(html).toContain('Source code: https://github.com/insinya/insinya');
});
