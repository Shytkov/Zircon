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
    const latest = '# v2.1.0 — 20. 12. 2026\n\n## Web\n\n- Nový vzhľad webu.\n';
    const patch = '# v1.1.1 — 19. 12. 2026\n\n## Kontakty\n\n- Opravený odkaz na mapu.\n';
    const minor = '# v1.1.0 — 18. 12. 2026\n\n## Kontakty\n\n- Nastavenia mapy v kontaktoch.\n';
    await page.route('**/api/releases*', (r) => r.fulfill({ json: empty ? [] : [latest, patch, minor] }));
    await page.goto(empty ? '/admin/#zmeny' : '/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    if (!empty) {
      const link = page.getByRole('link', { name: 'História zmien 2.1.0' });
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
      const dates = article.locator('.panel__hint');
      await expect(picker).toHaveText('v2.1');
      await expect(dates).toHaveText(['v2.1.0 · 20. 12. 2026']);
      await picker.click();
      await expect(panel.getByRole('option')).toHaveText(['v2.1', 'v1.1']);
      await picker.press('ArrowDown');
      await picker.press('Escape');
      await expect(picker).toHaveText('v2.1');
      await picker.press('Enter');
      await picker.press('End');
      await picker.press('Enter');
      await expect(picker).toHaveText('v1.1');
      await expect(dates).toHaveText(['v1.1.1 · 19. 12. 2026', 'v1.1.0 · 18. 12. 2026']);
      await expect(article.getByRole('listitem')).toHaveText([
        'Opravený odkaz na mapu.',
        'Nastavenia mapy v kontaktoch.',
      ]);
      await expect(page.locator('#status')).toBeEmpty();
      await expect(page.locator('#save')).toBeDisabled();
      await page.screenshot({ path: info.outputPath('history.png') });
      await expect(panel.getByRole('link')).toHaveClass(/btn--ghost/);
      const download = page.waitForEvent('download');
      await panel.getByRole('link', { name: 'Stiahnuť' }).click();
      const file = await download;
      expect(file.suggestedFilename()).toBe('v1.1.md');
      expect(readFileSync(await file.path(), 'utf8')).toBe(patch + '\n---\n\n' + minor);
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
  await expect(page.getByRole('option')).toHaveText(['v0.2', 'v0.1']);
  await expect(page.locator('.history-note .panel__hint')).toHaveText([
    'v0.2.1 · 3. 1. 2026',
    'v0.2.0 · 2. 1. 2026',
  ]);
  await page.getByRole('option', { name: 'v0.1', exact: true }).click();
  await expect(page.locator('.history-note strong')).toHaveText('Staršia verzia.');
  await expect(page.getByRole('combobox', { name: 'Pondelok od' })).toHaveText('8:00');
  await expect(page.getByRole('combobox', { name: 'Sobota od' })).toBeDisabled();
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth),
  ).toBe(true);
  expect(calls).toEqual([]);
});
