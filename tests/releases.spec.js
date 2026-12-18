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
    await page.goto('/admin/#zmeny');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    const panel = page.locator('#panel-releases');
    await expect(panel).toBeVisible();
    await expect(page.locator('#save')).toBeHidden();
    await expect(page.locator('#view')).toBeHidden();
    if (empty) await expect(panel).toContainText('Zatiaľ');
    else {
      await expect(panel.locator('details[open]')).toHaveCount(1);
      await expect(panel.locator('details[open]')).toContainText('v1.1.0');
      await page.screenshot({ path: info.outputPath('history.png') });
      const download = page.waitForEvent('download');
      await panel.getByRole('link').click();
      const file = await download;
      expect(file.suggestedFilename()).toBe('v1.1.0.md');
      expect(readFileSync(await file.path(), 'utf8')).toBe(note);
      await panel.locator('summary').last().click();
      await expect(panel.locator('details[open]')).toHaveCount(2);
    }
    await page.locator('#tab-hero').click();
    await expect(page.locator('#save')).toBeVisible();
  });
}
