// The students' page. The fixture was published by the app itself from fictional students, so this checks
// the real decryption (PBKDF2 + AES-GCM in each browser's own WebCrypto) end to end.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('fs'), path = require('path');

const FIX = path.join(__dirname, '..', 'fixtures', 'students-page');
const expected = JSON.parse(fs.readFileSync(path.join(FIX, 'expect.json'), 'utf8'));
const codes = Object.fromEntries(fs.readFileSync(path.join(FIX, 'codes.csv'), 'utf8').trim().split('\n').slice(1).map(l => {
  const m = l.match(/^([^,]*),"?(.*?)"?,([^,]*),([^,]*)$/); return [m[1], m[4]];
}));
const PAGE = 'tests/fixtures/students-page/index.html';

async function lookUp(page, sch, code, name) {
  await expect(page.locator('#go')).toBeEnabled({ timeout: 20000 });   // enabled once the data has loaded
  await page.fill('#sid', sch); await page.fill('#cd', code); await page.fill('#nmi', name);
  await page.click('#go');
  await expect(page.locator('#res:not([hidden]), #err:not([hidden])').first()).toBeVisible({ timeout: 45000 });
}

for (const s of expected.slice(0, 3)) {
  test('a student sees their own record: ' + s.name, async ({ page }) => {
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(PAGE);
    await lookUp(page, s.sch, codes[s.sch], s.name.split(', ')[1]);
    await expect(page.locator('#res')).toBeVisible();
    await expect(page.locator('#res')).toContainText(s.name);
    if (s.t !== null) await expect(page.locator('#t')).toHaveText(String(s.t));
    expect(errors).toEqual([]);
  });
}

test('a wrong code shows no record', async ({ page }) => {
  const s = expected[0];
  await page.goto(PAGE);
  await lookUp(page, s.sch, 'AAA-AAA', s.name.split(', ')[1]);
  await expect(page.locator('#err')).toBeVisible();
  await expect(page.locator('#res')).toBeHidden();
});

test('a student cannot open another student\'s record with their own code', async ({ page }) => {
  const [a, b] = expected;
  await page.goto(PAGE);
  await lookUp(page, b.sch, codes[a.sch], b.name.split(', ')[1]);
  await expect(page.locator('#res')).toBeHidden();
});

test('the published page has no serious accessibility problems', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#go')).toBeEnabled({ timeout: 20000 });
  const r = await new AxeBuilder({ page }).analyze();
  const bad = r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map(v => v.id + ': ' + v.help + ' (' + v.nodes.length + ')')).toEqual([]);
});

test('the teachers\' students page explains an incomplete link', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.getByText('This link is not complete. Ask your teacher for the full lookup link.')).toBeVisible();
});
