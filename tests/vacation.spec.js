import { expect, test } from '@playwright/test';
import { normalizeVacation } from '../lib/vacation.js';

const period = { start: '2026-12-28', end: '2027-01-05' };
const empty = { start: '', end: '' };
const title = 'Ambulancia má dovolenku';

test.describe('public vacation notice', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('shows the notice on every public page and leaves booking available', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-27T23:00:00Z')); // First day in Bratislava.
    await page.route('**/api/vacation?fresh', (route) => route.fulfill({ json: period }));
    await page.goto('/sluzby/');
    const servicePaths = await page
      .locator('main a[href^="/sluzby/"]')
      .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')))]);
    expect(servicePaths).toHaveLength(7);

    for (const path of ['/', '/cennik/', '/novi-pacienti/', '/sluzby/', ...servicePaths]) {
      await page.goto(path);
      const notice = page.locator('header.header + .vacation-notice');
      await expect(notice).toBeVisible();
      await expect(notice).toContainText(title);
      await expect(notice.locator('time')).toHaveText(['28. 12. 2026', '5. 1. 2027']);
      await expect(page.locator('.vacation-notice')).toHaveCount(1);
    }

    await page.goto('/');
    await expect(page.locator('#hours-today')).toHaveText(title);
    await expect(page.locator('#opening-hours .is-today')).toHaveCount(0);
    await page.locator('.header [data-modal-open]').click();
    await expect(page.locator('#booking-modal')).toBeVisible();
  });

  for (const [label, time, data, visible] of [
    ['one minute before the start', '2026-12-27T22:59:00Z', period, false],
    ['the last minute of the end date', '2027-01-05T22:59:00Z', period, true],
    ['the first minute after the end date', '2027-01-05T23:00:00Z', period, false],
    ['a one-day vacation', '2026-12-28T10:00:00Z', { start: period.start, end: period.start }, true],
    ['no vacation configured', '2026-12-28T10:00:00Z', empty, false],
    ['the vacation request fails', '2026-12-28T10:00:00Z', null, false],
  ]) {
    test(label, async ({ page }) => {
      await page.clock.setFixedTime(new Date(time));
      await page.route('**/api/vacation?fresh', (route) =>
        route.fulfill({ status: data ? 200 : 500, json: data }),
      );
      await page.goto('/');
      await expect(page.locator('#hours-today')).toBeVisible();
      if (visible) await expect(page.locator('.vacation-notice')).toBeVisible();
      else {
        await expect(page.locator('.vacation-notice')).toHaveCount(0);
        await expect(page.locator('#hours-today')).not.toHaveText(title);
      }
    });
  }
});

test('vacation API rejects unauthorized, invalid and incomplete changes', async ({ request }) => {
  expect((await request.put('/api/vacation', { data: period })).status()).toBe(401);
  for (const data of [
    { start: '2027-01-06', end: '2027-01-05' },
    { start: '2027-02-29', end: '2027-03-01' },
    { start: '2026-12-28', end: '' },
    { start: '0000-01-01', end: '2027-03-01' },
    { start: '26. 12. 2026', end: '2027-03-01' },
    {},
  ]) {
    const response = await request.put('/api/vacation', { headers: { authorization: 'Bearer admin' }, data });
    expect(response.status(), JSON.stringify(data)).toBe(400);
  }
  expect((await request.get('/api/vacation?fresh')).ok()).toBe(true);
});

test('admin validates, saves, reloads and clears dates through Kontakty', async ({ page }) => {
  let saved = empty;
  let writes = 0;
  await page.route('**/api/vacation*', (route) => {
    if (route.request().method() === 'PUT') {
      expect(route.request().headers().authorization).toBe('Bearer admin');
      writes++;
      saved = normalizeVacation(route.request().postDataJSON());
    }
    return route.fulfill({ json: saved });
  });
  await page.route('**/api/contacts', (route) => {
    expect(route.request().method()).not.toBe('PUT');
    return route.fallback();
  });

  await page.goto('/admin/#kontakty');
  await page.locator('#password').fill('admin');
  await page.locator('#login-form button[type="submit"]').click();

  const card = page.getByRole('region', { name: 'Dovolenka' });
  const start = card.getByLabel('Začiatok dovolenky', { exact: true });
  const end = card.getByLabel('Koniec dovolenky', { exact: true });
  const save = page.getByRole('button', { name: 'Uložiť', exact: true });
  await expect(start).toBeEnabled();
  await expect(start).toHaveValue('');
  await expect(end).toHaveValue('');
  await expect(save).toBeDisabled();

  await start.fill(period.start);
  await save.click();
  await expect(end).toBeFocused();
  await expect(end).toHaveAttribute('aria-invalid', 'true');
  await expect(card.getByText('Zadajte platný koniec dovolenky.')).toBeVisible();

  await end.fill('2026-12-27');
  await save.click();
  await expect(card.getByText('Koniec dovolenky nemôže byť pred jej začiatkom.')).toBeVisible();
  expect(writes).toBe(0);

  await end.fill(period.end);
  await expect(end).not.toHaveAttribute('aria-invalid');
  await save.click();
  await expect(page.locator('#status')).toHaveText(/^Uložené /);
  expect(saved).toMatchObject(period);
  expect(writes).toBe(1);

  await page.reload();
  await expect(start).toHaveValue(period.start);
  await expect(end).toHaveValue(period.end);
  await expect(page.locator('#status')).toHaveText(/^Uložené /);
  await start.clear();
  await end.clear();
  await save.click();
  await expect(page.locator('#status')).toHaveText(/^Uložené /);
  expect(saved).toMatchObject(empty);
  expect(writes).toBe(2);
});
