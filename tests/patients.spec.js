import { test, expect } from '@playwright/test';

// "Noví pacienti": the home page block that leads to /novi-pacienti/, the page itself,
// and search on Cenník.
// Prices are served from a fixed list, so the tests do not depend on what the admin saved.

const PRICES = {
  categories: [
    {
      title: 'Diagnostika',
      items: [
        { name: 'Akútne vyšetrenie', price: '15 €', price2: '25 €' },
        { name: 'Komplexné vstupné vyšetrenie (dokumentácia, RTG)', price: '30 €', price2: '30 €' },
        { name: 'RTG snímka', price: '5 €', price2: '8 €' },
      ],
    },
    {
      title: 'Záchovná stomatológia',
      items: [
        { name: 'Jednoplôšková výplň (front)', price: '40 €', price2: '50 €' },
        { name: 'Dvojplôšková výplň (front)', price: '55 €', price2: '65 €' },
      ],
    },
    {
      title: 'Endodoncia',
      items: [{ name: 'Endodoncia 1-koreňového zuba', price: '90 €', price2: '110 €' }],
    },
  ],
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/prices*', (route) => route.fulfill({ json: PRICES }));
});

test('home page block leads to the new patients page', async ({ page }) => {
  await page.goto('/');
  const block = page.locator('.appointment__patients');
  await expect(block.getByRole('heading', { name: 'Noví pacienti' })).toBeVisible();
  await block.getByRole('link', { name: 'Informácie o prvej návšteve' }).click();
  await expect(page).toHaveURL(/\/novi-pacienti\/$/);
});

test('the public menu links directly to the new patients page', async ({ page }) => {
  await page.goto('/cennik/');
  const nav = page.getByRole('navigation', { name: 'Hlavné menu' });
  const patients = nav.getByRole('link', { name: 'Noví pacienti' });
  await expect(nav.locator(':scope > :first-child')).toHaveText('Noví pacienti');
  // Blue only on its own page, like the other links
  const kontakt = nav.getByRole('link', { name: 'Kontakt' });
  const grey = await kontakt.evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).color);
  await expect(patients).toHaveCSS('color', grey);
  await patients.click();
  await expect(page).toHaveURL(/\/novi-pacienti\/$/);
  await expect(patients).toHaveAttribute('aria-current', 'page');
  await page.mouse.move(0, 400);
  await expect(patients).toHaveCSS('color', 'rgb(14, 84, 174)');
});

test('new patients page: first-visit route and booking popup', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/novi-pacienti/');
  await expect(page).toHaveTitle('Noví pacienti: prvá návšteva u zubára – Zircon');
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Noví pacienti');
  const route = page.locator('#patient-visit');
  await expect(route.getByRole('heading', { level: 2 })).toHaveText([
    'Dohodnite si termín',
    'Príprava na návštevu',
    'Najprv sa zoznámime',
    'Vyšetríme váš chrup',
    'Dohodneme sa na ďalšom postupe',
  ]);
  await expect(route.getByText('Preukaz poistenca')).toBeVisible();

  await route.getByRole('link', { name: 'Dohodnúť termín' }).click();
  const dialog = page.locator('#booking-modal');
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/novi-pacienti\/$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  expect(errors).toEqual([]);
});

test('Cenník opens with a search from the URL', async ({ page }) => {
  await page.goto('/cennik/?q=vstupn%C3%A9+vy%C5%A1etrenie');
  await expect(page).toHaveURL(/\/cennik\/\?q=/);
  await expect(page.getByLabel('Vyhľadať výkon')).toHaveValue('vstupné vyšetrenie');
  const rows = page.locator('#pricing-list tbody tr:visible');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Komplexné vstupné vyšetrenie');
});

test.describe('Cenník search', () => {
  test('finds treatments without diacritics and by everyday words', async ({ page }) => {
    await page.goto('/cennik/');
    const query = page.getByLabel('Vyhľadať výkon');
    const rows = page.locator('#pricing-list tbody tr:visible');
    const count = page.locator('#price-query-count');
    await expect(rows).toHaveCount(6);
    await expect(count).toBeHidden();

    await query.fill('vstupne');
    await expect(rows).toHaveCount(1);
    await expect(count).toHaveText('Počet výsledkov: 1');

    // "plomba" is what people call a "výplň"
    await query.fill('plomba');
    await expect(rows).toHaveCount(2);
    await expect(page.locator('#pricing-list .price-group:visible')).toHaveCount(1);

    await query.fill('rtg');
    await expect(rows).toHaveCount(2);

    await query.fill('korenove kanaliky');
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText('Endodoncia');

    await query.fill('');
    await expect(rows).toHaveCount(6);
    await expect(count).toBeHidden();
  });

  test('works together with the category chips', async ({ page }) => {
    await page.goto('/cennik/');
    await page.getByLabel('Vyhľadať výkon').fill('rtg');
    await page.locator('#pricing-nav').getByRole('button', { name: 'Záchovná stomatológia' }).click();
    await expect(page.locator('#pricing-list tbody tr:visible')).toHaveCount(0);
    await expect(page.locator('#price-query-count')).toHaveText('Počet výsledkov: 0');
    await page.locator('#pricing-nav').getByRole('button', { name: 'Diagnostika' }).click();
    await expect(page.locator('#pricing-list tbody tr:visible')).toHaveCount(2);
  });

  test('nothing found: a message and a button that clears the search', async ({ page }) => {
    await page.goto('/cennik/');
    const query = page.getByLabel('Vyhľadať výkon');
    await query.fill('xyz');
    const empty = page.locator('.price-search__empty');
    await expect(empty).toContainText('Nenašli sme žiadny výkon.');
    await expect(page.locator('#pricing-list .price-group:visible')).toHaveCount(0);
    await empty.getByRole('button', { name: 'Vymazať vyhľadávanie' }).click();
    await expect(query).toHaveValue('');
    await expect(query).toBeFocused();
    await expect(empty).toBeHidden();
    await expect(page.locator('#pricing-list tbody tr:visible')).toHaveCount(6);
  });

  test('stays hidden when the price list cannot be loaded', async ({ page }) => {
    await page.unroute('**/api/prices*');
    await page.route('**/api/prices*', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/cennik/');
    await expect(page.locator('.price-search')).toBeHidden();
  });
});
