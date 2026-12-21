import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SITE_URL } from '../lib/seo.mjs';

const tagUrl = 'https://www.googletagmanager.com/gtag/js?id=G-QC7YXYC1BW';
const disabled = 'ga-disable-G-QC7YXYC1BW';
const publicPages = [
  '/',
  '/cennik/',
  '/novi-pacienti/',
  '/sluzby/',
  ...readdirSync(new URL('../sluzby/', import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => '/sluzby/' + entry.name + '/'),
];

function settings(page) {
  return page.getByRole('button', { name: 'Nastavenia cookies' });
}

function panel(page) {
  return page.locator('#cookie-settings');
}

async function serveLocalSite(context, origin, baseURL) {
  await context.route(origin + '/**', async (route) => {
    const url = new URL(route.request().url());
    const response = await context.request.get(new URL(url.pathname + url.search, baseURL).href);
    await route.fulfill({ response });
  });
}

test.beforeEach(async ({ context }) => {
  // Requests are intercepted before any tag or measurements can reach Google.
  await context.route(/^https:\/\/[^/]*\.(?:googletagmanager|google-analytics)\.com\//, (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
});

for (const path of publicPages) {
  test('cookie banner and footer settings on ' + path, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(panel(page)).toBeVisible();
    await expect(settings(page)).toBeAttached();
    const box = await panel(page).boundingBox();
    const viewport = page.viewportSize();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    await page.getByRole('button', { name: 'Odmietnuť' }).click();
    await expect(panel(page)).toBeHidden();
    await settings(page).click();
    await expect(panel(page)).toBeVisible();
    await expect(panel(page).getByRole('heading')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(settings(page)).toBeFocused();
  });
}

test('GA4 loads only with consent and stops after revocation across tabs and visits', async ({
  page,
  context,
  baseURL,
}) => {
  await serveLocalSite(context, SITE_URL, baseURL);
  let tagRequests = 0;
  context.on('request', (request) => {
    if (request.url() === tagUrl) tagRequests++;
  });

  await page.goto(SITE_URL, { waitUntil: 'domcontentloaded' });
  await expect(panel(page)).toBeVisible();
  expect(tagRequests).toBe(0);
  expect(await page.evaluate((key) => globalThis[key], disabled)).toBe(true);

  await page.getByRole('button', { name: 'Odmietnuť' }).click();
  await page.goto(SITE_URL + '/cennik/', { waitUntil: 'domcontentloaded' });
  await expect(panel(page)).toBeHidden();
  expect(tagRequests).toBe(0);

  await settings(page).click();
  await Promise.all([page.waitForRequest(tagUrl), page.getByRole('button', { name: 'Prijať' }).click()]);
  expect(tagRequests).toBe(1);
  expect(await page.evaluate((key) => globalThis[key], disabled)).toBe(false);

  const other = await context.newPage();
  await Promise.all([
    other.waitForRequest(tagUrl),
    other.goto(SITE_URL + '/novi-pacienti/', { waitUntil: 'domcontentloaded' }),
  ]);
  await expect(panel(other)).toBeHidden();
  await context.addCookies([
    { name: '_ga', value: 'sample', domain: '.zircon-clinic.sk', path: '/' },
    { name: '_ga_QC7YXYC1BW', value: 'sample', url: SITE_URL },
  ]);

  await settings(page).click();
  await page.getByRole('button', { name: 'Odmietnuť' }).click();
  expect(await page.evaluate((key) => globalThis[key], disabled)).toBe(true);
  await expect.poll(() => other.evaluate((key) => globalThis[key], disabled)).toBe(true);
  expect(await context.cookies(SITE_URL)).toEqual([]);

  await other.reload({ waitUntil: 'domcontentloaded' });
  await expect(panel(other)).toBeHidden();
  expect(tagRequests).toBe(2);

  await page.goto(SITE_URL + '/admin/', { waitUntil: 'domcontentloaded' });
  await expect(panel(page)).toHaveCount(0);
  await expect(settings(page)).toHaveCount(0);
  expect(tagRequests).toBe(2);
});

test('accepting on localhost or preview never loads GA4', async ({ page, context, baseURL }) => {
  const preview = 'https://zircon-clinic-preview.vercel.app';
  await serveLocalSite(context, preview, baseURL);
  const tags = [];
  context.on('request', (request) => {
    if (request.url() === tagUrl) tags.push(request.url());
  });

  for (const origin of [baseURL, preview]) {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Prijať' }).click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(panel(page)).toBeHidden();
    await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);
  }
  expect(tags).toEqual([]);
});
