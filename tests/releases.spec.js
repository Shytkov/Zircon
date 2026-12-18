import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { validateRelease } from '../lib/releases.js';

test('release API requires login', async ({ request }) => {
  for (const url of [
    '/api/releases',
    '/releases/v1.0.0.md',
    '/releases/README.md',
    '/%72eleases/v1.0.0.md',
  ]) {
    expect((await request.get(url)).status()).toBe(404);
  }
  expect((await request.get('/api/releases', { headers: { authorization: 'Bearer wrong' } })).status()).toBe(
    404,
  );
  const response = await request.get('/api/releases', { headers: { authorization: 'Bearer admin' } });
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('no-store');
  expect(await response.json()).toContain(
    readFileSync('releases/v1.0.0.md', 'utf8').replaceAll('\r\n', '\n'),
  );
});
test('release format requires matching tag and a section', () => {
  expect(() => validateRelease('v1.0.0.md', '# v1.0.1 — 1. 1. 2026\n## Web\n- Text')).toThrow();
  expect(() => validateRelease('v1.0.0.md', '# v1.0.0 — 1. 1. 2026\n## Web')).toThrow();
});
for (const empty of [true, false]) {
  test('release history ' + (empty ? 'before first release' : 'with download'), async ({ page }, info) => {
    const note =
      '# v1.1.0 — 18. 12. 2026\n\n## Kontakty\n\n- Odkaz na mapu môžete upraviť v sekcii Kontakty.\n';
    await page.route('**/api/releases*', (r) =>
      r.fulfill({ json: empty ? [] : [note, note.replace('1.1.0', '1.0.0')] }),
    );
    await page.goto(empty ? '/admin/#zmeny' : '/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    if (!empty) {
      const link = page.getByRole('link', { name: 'História zmien 1.1.0' });
      await expect(page.getByRole('tab')).toHaveCount(5);
      await link.click();
      await expect(page).toHaveURL(/#zmeny$/);
      await expect(link).toHaveAttribute('aria-current', 'page');
    }
    const panel = page.locator('#panel-releases');
    await expect(panel).toBeVisible();
    await expect(page.locator('#save')).toBeHidden();
    await expect(page.locator('#view')).toBeHidden();
    if (empty) await expect(panel).toContainText('Zatiaľ');
    else {
      const picker = panel.getByRole('combobox', { name: 'Verzia' });
      const article = panel.getByRole('article');
      await expect(picker).toHaveText('v1.1.0');
      await expect(article).toContainText('v1.1.0');
      await picker.click();
      await picker.press('ArrowDown');
      await picker.press('Escape');
      await expect(picker).toHaveText('v1.1.0');
      await picker.press('Enter');
      await picker.press('End');
      await picker.press('Enter');
      await expect(article).toContainText('v1.0.0');
      await expect(page.locator('#status')).toBeEmpty();
      await expect(page.locator('#save')).toBeDisabled();
      await page.screenshot({ path: info.outputPath('history.png') });
      await expect(panel.getByRole('link')).toHaveClass(/btn--ghost/);
      const download = page.waitForEvent('download');
      await panel.getByRole('link', { name: 'Stiahnuť' }).click();
      const file = await download;
      expect(file.suggestedFilename()).toBe('v1.0.0.md');
      expect(readFileSync(await file.path(), 'utf8')).toBe(note.replace('1.1.0', '1.0.0'));
    }
    await page.locator('#tab-hero').click();
    await expect(page.locator('#save')).toBeVisible();
  });
}

test('admin kit uses real controls without requesting private data', async ({ page }) => {
  const calls = [];
  page.on('request', (req) => {
    if (new URL(req.url()).pathname.startsWith('/api/')) calls.push(req.url());
  });
  await page.goto('/ui-kit/admin.html');
  const picker = page.getByRole('combobox', { name: 'Verzia' });
  await picker.click();
  await page.getByRole('option', { name: 'v0.1.0' }).click();
  await expect(page.locator('.history-note strong')).toHaveText('Staršia verzia.');
  await expect(page.getByRole('combobox', { name: 'Pondelok od' })).toHaveText('8:00');
  await expect(page.getByRole('combobox', { name: 'Sobota od' })).toBeDisabled();
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth),
  ).toBe(true);
  expect(calls).toEqual([]);
});
