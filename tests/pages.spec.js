import { test, expect } from '@playwright/test';

// Smoke tests: every page loads without errors from our own code.

function collectErrors(page, baseURL) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    // Third-party frames (Google Maps, fonts) log their own noise; only our origin counts.
    const url = msg.location().url;
    // The site has no favicon yet; the browser's automatic /favicon.ico request is not our bug.
    if (url.endsWith('/favicon.ico')) return;
    if (msg.type() === 'error' && url.startsWith(baseURL)) errors.push(`${msg.text()} (${url})`);
  });
  page.on('response', (res) => {
    if (res.url().startsWith(baseURL) && res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
  });
  return errors;
}

test('home page', async ({ page, baseURL }) => {
  const errors = collectErrors(page, baseURL);
  await page.goto('/');
  await expect(page).toHaveTitle(/Zircon/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk');
  await expect(page.locator('.hero__title')).toBeVisible();
  // Lucide icons were rendered (the <i> placeholders became <svg>)
  await expect(page.locator('.promo__icon')).toHaveJSProperty('tagName', 'svg');
  // Live map points at the clinic's address
  await expect(page.locator('.map__frame')).toHaveAttribute('src', /Ro%C5%BE%C5%88avsk%C3%A1\+605/);
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('price list page', async ({ page, baseURL }) => {
  const errors = collectErrors(page, baseURL);
  await page.goto('/cennik/');
  await expect(page.locator('#pricing-list .price-table').first()).toBeVisible();
  await expect(page.locator('#pricing-list .price-table tbody tr').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('admin shows the login form', async ({ page, baseURL }) => {
  const errors = collectErrors(page, baseURL);
  await page.goto('/admin/');
  await expect(page.locator('#login-form')).toBeVisible();
  await expect(page.locator('#editor')).toBeHidden();
  expect(errors).toEqual([]);
});

test('admin rejects a wrong password', async ({ page }) => {
  await page.goto('/admin/');
  await page.locator('#password').fill('definitely-wrong');
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator('#login-error')).toBeVisible();
  await expect(page.locator('#editor')).toBeHidden();
});
