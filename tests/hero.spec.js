import { test, expect } from '@playwright/test';

// Home page hero texts: the eyebrow and the rotating title phrases come from /api/hero and are
// edited on the admin's "Úvod" section. Saving is intercepted, so tests never change local data.

const HERO = {
  eyebrow: 'Ukážkový štítok',
  phrases: ['Prvý ukážkový nadpis', 'Druhý nadpis s krátkym v', 'Tretí nadpis'],
};
const auth = { authorization: 'Bearer admin' };

const mockHero = (page, hero = HERO) =>
  page.route('**/api/hero*', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: hero }) : route.fallback(),
  );

test.describe('home page', () => {
  const title = (page) => page.locator('.hero__title');
  const active = (page) => page.locator('.hero__phrase.is-active');

  test('shows the texts from the admin and rotates them', async ({ page }) => {
    await page.clock.install();
    await mockHero(page);
    await page.goto('/');
    await expect(title(page)).toHaveAttribute('data-loaded', '');
    await expect(page.locator('.hero__eyebrow')).toHaveText(HERO.eyebrow);
    await expect(page.locator('.hero__phrase')).toHaveCount(3);
    await expect(active(page)).toHaveText(HERO.phrases[0]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(HERO.phrases[0]);

    await page.clock.runFor(5500);
    await expect(active(page)).toHaveCount(1);
    // A one-letter word stays with the next one: "s krátkym", "krátkym v" is the end of the text.
    await expect(active(page)).toHaveText('Druhý nadpis s krátkym v');
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/^Druhý nadpis/);
  });

  test('a single phrase does not change', async ({ page }) => {
    await page.clock.install();
    await mockHero(page, { eyebrow: 'Štítok', phrases: ['Jediný nadpis'] });
    await page.goto('/');
    await expect(title(page)).toHaveAttribute('data-loaded', '');
    await page.clock.runFor(20000);
    await expect(page.locator('.hero__phrase')).toHaveCount(1);
    await expect(active(page)).toHaveText('Jediný nadpis');
  });

  test('keeps the texts from the HTML if the request fails', async ({ page }) => {
    await page.route('**/api/hero*', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('.hero__eyebrow')).toHaveText('Zubná klinika Zircon');
    await expect(active(page)).toHaveText('Váš zubár v Moldave nad Bodvou');
    await expect(page.locator('.hero__phrase')).toHaveCount(3);
  });
});

test.describe('API /api/hero', () => {
  test('serves the eyebrow and the phrases', async ({ request }) => {
    const res = await request.get('/api/hero');
    expect(res.ok()).toBe(true);
    const data = await res.json();
    expect(typeof data.eyebrow).toBe('string');
    expect(Array.isArray(data.phrases)).toBe(true);
  });

  test('refuses to save without the password', async ({ request }) => {
    const res = await request.put('/api/hero', { data: HERO });
    expect(res.status()).toBe(401);
  });

  test('refuses missing, too many or too long texts', async ({ request }) => {
    const bad = [
      { eyebrow: '', phrases: ['Nadpis'] },
      { eyebrow: 'x'.repeat(41), phrases: ['Nadpis'] },
      { eyebrow: 'Štítok', phrases: [] },
      { eyebrow: 'Štítok', phrases: ['  ', ''] },
      { eyebrow: 'Štítok', phrases: ['1', '2', '3', '4', '5', '6'] },
      { eyebrow: 'Štítok', phrases: ['x'.repeat(46)] },
      { eyebrow: 'Štítok', phrases: 'nie je zoznam' },
    ];
    for (const data of bad) {
      const res = await request.put('/api/hero', { headers: auth, data });
      expect(res.status(), JSON.stringify(data).slice(0, 80)).toBe(400);
    }
  });
});

test.describe('admin', () => {
  let saved;

  test.beforeEach(async ({ page }) => {
    saved = null;
    await mockHero(page);
    await page.route('**/api/hero', (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      saved = route.request().postDataJSON();
      return route.fulfill({ json: { ...saved, updatedAt: new Date().toISOString() } });
    });
    await page.goto('/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    await expect(page.locator('#editor')).toBeVisible();
  });

  const phrase = (page, n) => page.getByRole('textbox', { name: `Nadpis ${n}`, exact: true });
  const rows = (page) => page.locator('#hero-phrases .phrase');

  test('"Úvod" is the first section and opens by default', async ({ page }) => {
    await expect(page.getByRole('tab').first()).toHaveText('Úvod');
    await expect(page.getByRole('tab', { name: 'Úvod' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panel-hero')).toBeVisible();
    await expect(page.locator('#section-title')).toHaveText('Úvod');
    await expect(page.locator('#view')).toHaveAttribute('href', '/');
    await expect(page.getByRole('tab', { name: 'Otváracie hodiny' })).toHaveCount(0);
  });

  test('shows the saved texts with their length', async ({ page }) => {
    await expect(page.getByLabel('Text v ružovom štítku')).toHaveValue(HERO.eyebrow);
    await expect(rows(page)).toHaveCount(3);
    await expect(phrase(page, 1)).toHaveValue(HERO.phrases[0]);
    await expect(phrase(page, 3)).toHaveValue(HERO.phrases[2]);
    await expect(rows(page).nth(0).locator('.count__num')).toHaveText(`${HERO.phrases[0].length} / 45`);
    await expect(page.locator('#save')).toBeDisabled();

    await phrase(page, 3).fill('x'.repeat(60));
    await expect(phrase(page, 3)).toHaveValue('x'.repeat(45));
    await expect(rows(page).nth(2).locator('.count__num')).toHaveText('45 / 45');
    await expect(rows(page).nth(2).locator('.count__num')).toHaveClass(/count__num--near/);
  });

  test('at most five phrases, at least one', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    const add = page.getByRole('button', { name: 'Pridať nadpis' });
    await add.click();
    await expect(phrase(page, 4)).toBeFocused();
    await add.click();
    await expect(rows(page)).toHaveCount(5);
    await expect(add).toBeDisabled();

    for (let i = 0; i < 4; i++)
      await rows(page).last().getByRole('button', { name: 'Odstrániť nadpis' }).click();
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first().getByRole('button', { name: 'Odstrániť nadpis' })).toBeDisabled();
    await expect(add).toBeEnabled();
  });

  test('reorders, removes and saves', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    await expect(rows(page).first().getByRole('button', { name: 'Posunúť hore' })).toBeDisabled();
    await expect(rows(page).last().getByRole('button', { name: 'Posunúť dole' })).toBeDisabled();

    await rows(page).nth(2).getByRole('button', { name: 'Posunúť hore' }).click();
    await expect(phrase(page, 2)).toHaveValue(HERO.phrases[2]);
    await rows(page).nth(0).getByRole('button', { name: 'Odstrániť nadpis' }).click();
    await page.getByLabel('Text v ružovom štítku').fill('Nový štítok');
    // An empty extra row is dropped.
    await page.getByRole('button', { name: 'Pridať nadpis' }).click();
    await expect(page.locator('#status')).toHaveText('Neuložené zmeny');
    await page.locator('#save').click();

    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    expect(saved).toEqual({ eyebrow: 'Nový štítok', phrases: [HERO.phrases[2], HERO.phrases[1]] });
  });

  test('the eyebrow and one phrase are required', async ({ page }) => {
    await page.getByLabel('Text v ružovom štítku').fill('');
    await page.locator('#save').click();
    await expect(page.getByLabel('Text v ružovom štítku')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Text v ružovom štítku')).toBeFocused();
    await expect(page.locator('#status')).toHaveText('Opravte zvýraznené polia');

    await page.getByLabel('Text v ružovom štítku').fill('Štítok');
    for (const n of [1, 2, 3]) await phrase(page, n).fill('');
    await page.locator('#save').click();
    await expect(phrase(page, 1)).toHaveAttribute('aria-invalid', 'true');
    await expect(phrase(page, 1)).toBeFocused();
    expect(saved).toBeNull();
  });
});
