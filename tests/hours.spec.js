import { test, expect } from '@playwright/test';

// Opening hours: shown on the home page from /api/hours, edited on the admin's second tab.
// Saving is intercepted in the browser, so tests never change the local data file.

const WEEK = [
  { closed: false, from: '7:30', to: '16:00' },
  { closed: false, from: '8:00', to: '15:00' },
  { closed: false, from: '8:00', to: '15:00' },
  { closed: true },
  { closed: false, from: '8:00', to: '12:15' },
  { closed: true },
  { closed: true },
];

const mockHours = (page, days = WEEK) =>
  page.route('**/api/hours*', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: { days } }) : route.fallback(),
  );

test.describe('home page', () => {
  test('shows the hours from the admin', async ({ page }) => {
    await mockHours(page);
    await page.goto('/');
    const grid = page.locator('#opening-hours');
    await expect(grid).toHaveAttribute('data-loaded', '');
    await expect(grid.locator('dt')).toHaveText([
      'Pondelok',
      'Utorok',
      'Streda',
      'Štvrtok',
      'Piatok',
      'Sobota',
      'Nedeľa',
    ]);
    await expect(grid.locator('dd')).toHaveText([
      '7:30-16:00',
      '8:00-15:00',
      '8:00-15:00',
      'neordinuje',
      '8:00-12:15',
      'neordinuje',
      'neordinuje',
    ]);
  });

  test('keeps the hours from the HTML when the request fails', async ({ page }) => {
    await page.route('**/api/hours*', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    const grid = page.locator('#opening-hours');
    await expect(grid.locator('dd').first()).toHaveText('8:00-15:00');
    await expect(grid).not.toHaveAttribute('data-loaded');
  });
});

test.describe('today in the contact block', () => {
  // Monday 14 December 2026; times are clinic time (Europe/Bratislava, UTC+1 in winter).
  const cases = [
    ['before opening', '2026-12-14T07:00:00+01:00', 'Pondelok', 'Dnes ordinujeme od 7:30 do 16:00', false],
    ['while open', '2026-12-14T10:00:00+01:00', 'Pondelok', 'Dnes ordinujeme do 16:00', false],
    ['after closing', '2026-12-14T17:00:00+01:00', 'Pondelok', 'Dnes už neordinujeme', true],
    ['on a closed day', '2026-12-17T10:00:00+01:00', 'Štvrtok', 'Dnes neordinujeme', true],
  ];
  for (const [name, time, day, text, closed] of cases) {
    test(name, async ({ page }) => {
      await page.clock.setFixedTime(new Date(time));
      await mockHours(page);
      await page.goto('/');
      const badge = page.locator('#hours-today');
      await expect(badge).toHaveText(text);
      await expect(badge).toBeVisible();
      if (closed) await expect(badge).toHaveClass(/is-closed/);
      else await expect(badge).not.toHaveClass(/is-closed/);
      const today = page.locator('#opening-hours .is-today');
      await expect(today).toHaveCount(2);
      await expect(today.first()).toHaveText(day);
    });
  }

  test.describe('visitor in another time zone', () => {
    test.use({ timezoneId: 'America/New_York' });
    test('uses the clinic time', async ({ page }) => {
      // Monday 21:00 in New York is already Tuesday 3:00 in Slovakia.
      await page.clock.setFixedTime(new Date('2026-12-15T02:00:00Z'));
      await mockHours(page);
      await page.goto('/');
      await expect(page.locator('#hours-today')).toHaveText('Dnes ordinujeme od 8:00 do 15:00');
      await expect(page.locator('#opening-hours dt.is-today')).toHaveText('Utorok');
    });
  });

  test('works with the hours from the HTML when the request fails', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-18T09:00:00+01:00'));
    await page.route('**/api/hours*', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    await expect(page.locator('#hours-today')).toHaveText('Dnes ordinujeme do 13:00');
    await expect(page.locator('#opening-hours dt.is-today')).toHaveText('Piatok');
  });
});

test.describe('API', () => {
  const auth = { authorization: 'Bearer admin' };

  test('serves seven days', async ({ request }) => {
    const res = await request.get('/api/hours');
    expect(res.ok()).toBe(true);
    expect((await res.json()).days).toHaveLength(7);
  });

  test('refuses to save without the password', async ({ request }) => {
    const res = await request.put('/api/hours', { data: { days: WEEK } });
    expect(res.status()).toBe(401);
  });

  test('refuses wrong hours', async ({ request }) => {
    const bad = [
      WEEK.map((d, i) => (i === 0 ? { closed: false, from: '15:00', to: '8:00' } : d)),
      WEEK.map((d, i) => (i === 0 ? { closed: false, from: '8:10', to: '15:00' } : d)),
      WEEK.map((d, i) => (i === 0 ? { closed: false, from: '5:00', to: '15:00' } : d)),
      WEEK.slice(0, 6),
    ];
    for (const days of bad) {
      const res = await request.put('/api/hours', { headers: auth, data: { days } });
      expect(res.status(), JSON.stringify(days)).toBe(400);
    }
  });
});

// The hours are a card in the admin's "Kontakty" section, saved with the contacts by one button.
test.describe('admin', () => {
  let saved;
  let savedContacts;

  test.beforeEach(async ({ page }) => {
    saved = null;
    savedContacts = null;
    await mockHours(page);
    await page.route('**/api/hours', (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      saved = route.request().postDataJSON();
      return route.fulfill({ json: { ...saved, updatedAt: new Date().toISOString() } });
    });
    await page.route('**/api/contacts', (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      savedContacts = route.request().postDataJSON();
      return route.fulfill({ json: { ...savedContacts, updatedAt: new Date().toISOString() } });
    });
    await page.goto('/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    await expect(page.locator('#editor')).toBeVisible();
    await page.getByRole('tab', { name: 'Kontakty' }).click();
  });

  const picker = (page, name) => page.getByRole('combobox', { name });

  test('the hours are a card under Kontakty, the old #hodiny link leads there', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Otváracie hodiny' })).toHaveCount(0);
    await expect(page.locator('#panel-contacts #hours-card')).toBeVisible();
    await expect(page.locator('#section-title')).toHaveText('Kontakty');
    await expect(page.locator('#view')).toHaveAttribute('href', '/#kontakt');
    await expect(page).toHaveURL(/#kontakty$/);

    await page.getByRole('tab', { name: 'Kontakty' }).press('ArrowUp');
    await expect(page.getByRole('tab', { name: 'Cenník' })).toBeFocused();
    await expect(page.locator('#panel-prices')).toBeVisible();
    await expect(page.locator('#hours-card')).toBeHidden();
    await expect(page.locator('#view')).toHaveAttribute('href', '/cennik/');
    await page.reload();
    await expect(page.locator('#panel-prices')).toBeVisible();

    await page.goto('/admin/#hodiny');
    await expect(page.getByRole('tab', { name: 'Kontakty' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#hours-card')).toBeInViewport();
  });

  test('one button saves both the contacts and the hours', async ({ page }) => {
    await page.locator('.day').nth(0).getByRole('checkbox').check();
    await expect(page.locator('#status')).toHaveText('Neuložené zmeny');
    await page.locator('#save').click();
    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    expect(saved?.days[0]).toEqual({ closed: true });
    // Only the changed part is sent.
    expect(savedContacts).toBeNull();

    await page.locator('#panel-contacts').getByLabel('Obec', { exact: true }).fill('Košice');
    await page.locator('.day').nth(0).getByRole('checkbox').uncheck();
    saved = null;
    await page.locator('#save').click();
    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    await expect(page.locator('#save')).toBeDisabled();
    expect(savedContacts?.city).toBe('Košice');
    expect(saved?.days[0].closed).toBe(false);
  });

  test('shows the saved hours', async ({ page }) => {
    await expect(picker(page, 'Pondelok od')).toHaveText('7:30');
    await expect(picker(page, 'Pondelok do')).toHaveText('16:00');
    await expect(page.locator('.day').nth(3).getByRole('checkbox')).toBeChecked();
    await expect(picker(page, 'Štvrtok od')).toBeDisabled();
    await expect(page.locator('#save')).toBeDisabled();
  });

  test('time picker works with the mouse and the keyboard', async ({ page }) => {
    const from = picker(page, 'Utorok od');
    await from.click();
    const list = page.getByRole('listbox', { name: 'Utorok od' });
    await expect(list).toBeVisible();
    await expect(from).toHaveAttribute('aria-expanded', 'true');
    await expect(list.getByRole('option', { name: '8:00', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await list.getByRole('option', { name: '9:15', exact: true }).click();
    await expect(list).toBeHidden();
    await expect(from).toHaveText('9:15');
    await expect(page.locator('#status')).toHaveText('Neuložené zmeny');
    await expect(page.locator('#save')).toBeEnabled();

    const to = picker(page, 'Utorok do');
    await to.focus();
    await to.press('ArrowDown'); // opens
    await to.press('ArrowDown');
    await to.press('ArrowDown');
    await to.press('Enter');
    await expect(to).toHaveText('15:30');
    await expect(to).toBeFocused();

    await to.press('Enter');
    await to.press('End');
    await to.press('Escape');
    await expect(page.getByRole('listbox', { name: 'Utorok do' })).toBeHidden();
    await expect(to).toHaveText('15:30');

    // A click elsewhere closes an open list.
    await from.click();
    await page.locator('#hours-title').click();
    await expect(list).toBeHidden();
  });

  test('"zatvorené" disables the times of the day', async ({ page }) => {
    const day = page.locator('.day').nth(1);
    await day.getByRole('checkbox').check();
    await expect(picker(page, 'Utorok od')).toBeDisabled();
    await expect(picker(page, 'Utorok do')).toBeDisabled();
    await day.getByRole('checkbox').uncheck();
    await expect(picker(page, 'Utorok od')).toBeEnabled();
    await expect(picker(page, 'Utorok od')).toHaveText('8:00');
  });

  test('closing time must be after opening time', async ({ page }) => {
    const from = picker(page, 'Streda od');
    await from.click();
    await page.getByRole('listbox', { name: 'Streda od' }).getByRole('option', { name: '16:00' }).click();
    await page.locator('#save').click();

    const error = page.locator('.day').nth(2).locator('.day__err');
    await expect(error).toHaveText('Čas „do“ musí byť neskôr ako „od“.');
    await expect(picker(page, 'Streda do')).toBeFocused();
    await expect(picker(page, 'Streda do')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#status')).toHaveText('Opravte zvýraznené polia');
    expect(saved).toBeNull();

    // Fixing the row removes the error.
    await picker(page, 'Streda do').click();
    await page.getByRole('listbox', { name: 'Streda do' }).getByRole('option', { name: '18:00' }).click();
    await expect(error).toBeHidden();
  });

  test('saves the hours', async ({ page }) => {
    await page.locator('.day').nth(5).getByRole('checkbox').uncheck();
    await picker(page, 'Sobota do').click();
    await page.getByRole('listbox', { name: 'Sobota do' }).getByRole('option', { name: '12:00' }).click();
    await page.locator('.day').nth(0).getByRole('checkbox').check();
    await page.locator('#save').click();

    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    await expect(page.locator('#save')).toBeDisabled();
    expect(saved).toEqual({
      days: [
        { closed: true },
        { closed: false, from: '8:00', to: '15:00' },
        { closed: false, from: '8:00', to: '15:00' },
        { closed: true },
        { closed: false, from: '8:00', to: '12:15' },
        { closed: false, from: '8:00', to: '12:00' },
        { closed: true },
      ],
    });
  });
});
