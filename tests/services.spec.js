import { test, expect } from '@playwright/test';

// Service pages, the "Sluzby" submenu and the links from the home page.

const services = [
  [
    '/sluzby/panoramaticky-rontgen/',
    'Panoramatický röntgen',
    'Panoramatický röntgen zubov, Moldava nad Bodvou – Zircon',
  ],
  ['/sluzby/dentalna-hygiena/', 'Dentálna hygiena', 'Dentálna hygiena v Moldave nad Bodvou – Zircon'],
  ['/sluzby/zubne-implantaty/', 'Zubné implantáty', 'Zubné implantáty v Moldave nad Bodvou – Zircon'],
  ['/sluzby/zubna-chirurgia/', 'Zubná chirurgia', 'Zubná chirurgia v Moldave nad Bodvou – Zircon'],
  ['/sluzby/bielenie-zubov/', 'Bielenie zubov', 'Bielenie zubov v Moldave nad Bodvou – Zircon'],
  [
    '/sluzby/korunky-a-mostiky/',
    'Korunky a mostíky',
    'Zubné korunky a mostíky v Moldave nad Bodvou – Zircon',
  ],
  ['/sluzby/zubne-vyplne/', 'Zubné výplne', 'Zubné výplne v Moldave nad Bodvou – Zircon'],
];

function collectErrors(page, baseURL) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    const url = msg.location().url;
    if (url.endsWith('/favicon.ico')) return;
    if (msg.type() === 'error' && url.startsWith(baseURL)) errors.push(`${msg.text()} (${url})`);
  });
  page.on('response', (res) => {
    if (res.url().startsWith(baseURL) && res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
  });
  return errors;
}

const toggle = (page) => page.locator('.nav__toggle');
const menu = (page) => page.locator('#nav-sluzby');

for (const [url, title, seoTitle] of services) {
  test(`service page ${url}`, async ({ page, baseURL }) => {
    const errors = collectErrors(page, baseURL);
    await page.goto(url);
    await expect(page).toHaveTitle(seoTitle);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('.service__image')).toBeVisible();
    expect(await page.locator('.service__image').evaluate((img) => img.naturalWidth > 0)).toBe(true);
    // The submenu marks this page as current
    await expect(menu(page).locator('[aria-current="page"]')).toHaveText(title);
    await expect(toggle(page)).toHaveClass(/nav__toggle--current/);
    await expect(page.locator('.service__back')).toHaveAttribute('href', '/sluzby/');
    await expect(page.locator('#o-osetreni')).toHaveAttribute('data-reveal', 'facts');
    await expect(page.locator('#indikacie')).toHaveAttribute('data-reveal', 'background');
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}

// Pages already filled with content: the blocks under the header, every photo loads, the price table
const filled = [
  ['/sluzby/panoramaticky-rontgen/', { facts: 3, steps: 4, prices: 1 }],
  ['/sluzby/dentalna-hygiena/', { facts: 4, steps: 4, prices: 5 }],
  ['/sluzby/zubne-implantaty/', { facts: 4, steps: 4, prices: 5 }],
  ['/sluzby/zubna-chirurgia/', { facts: 4, steps: 4, prices: 15 }],
  ['/sluzby/bielenie-zubov/', { facts: 4, steps: 4, prices: 2 }],
  ['/sluzby/korunky-a-mostiky/', { facts: 4, steps: 4, prices: 12 }],
];

for (const [url, counts] of filled) {
  test(`service content ${url}`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('.service-part')).toHaveCount(4);
    await expect(page.locator('.service-facts__item')).toHaveCount(counts.facts);
    await expect(page.locator('.service-grid > .card')).toHaveCount(4);
    await expect(page.locator('.service-steps__item')).toHaveCount(counts.steps);
    const related = page.locator('.service-part :is(.card__text, .service-note) a');
    expect(await related.count()).toBeGreaterThan(0);
    for (const link of await related.all()) {
      const href = await link.getAttribute('href');
      expect(services.map(([path]) => path)).toContain(href);
      expect(href).not.toBe(url);
    }
    await expect(page.locator('.price-table tbody tr')).toHaveCount(counts.prices);
    await expect(page.locator('.service-part [data-modal-open]')).toBeVisible();
    // Load the lazy photos and check that none is broken
    const images = page.locator('main img');
    for (let i = 0; i < (await images.count()); i++) await images.nth(i).scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        images.evaluateAll((imgs) => imgs.filter((img) => !img.complete || !img.naturalWidth).length),
      )
      .toBe(0);
    for (const alt of await images.evaluateAll((imgs) => imgs.map((img) => img.alt)))
      expect(alt).not.toBe('');
  });
}

test('fillings page opens booking and links to the filtered prices', async ({ page }) => {
  await page.goto('/sluzby/zubne-vyplne/');
  await expect(page.locator('.service-part')).toHaveCount(4);
  await expect(page.locator('.service-steps__item')).toHaveCount(4);
  const prices = page.locator('[data-service-price-items] .price-table');
  await expect(prices.locator('tbody tr')).toHaveCount(6);
  await expect(prices.getByRole('columnheader', { name: 'Poistenec' })).toBeVisible();
  await expect(prices.getByRole('columnheader', { name: 'Priama platba' })).toBeVisible();
  await expect(prices.getByText('Dočasná výplň')).toHaveCount(0);
  await expect(prices.getByText('mliečny zub', { exact: false })).toHaveCount(0);
  const stepImages = page.locator('.service-steps__image');
  await expect(stepImages).toHaveCount(4);
  for (const image of await stepImages.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(800);
    await expect(image).toHaveAttribute('alt', /\S/);
  }

  await page.locator('.service .service__actions [data-modal-open]').click();
  await expect(page.locator('#booking-modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#booking-modal')).toBeHidden();

  const priceLink = page.getByRole('link', { name: 'Ceny výplní' });
  await expect(page.locator('.service__actions a').filter({ hasText: /^Cenník$/ })).toHaveAttribute(
    'href',
    await priceLink.getAttribute('href'),
  );
  await priceLink.click();
  await expect(page).toHaveURL((url) => url.pathname === '/cennik/' && url.searchParams.get('q') === 'výplň');
  await expect(page.getByRole('searchbox')).toHaveValue('výplň');
});

test('fillings page keeps the price list link available if prices fail to load', async ({ page }) => {
  await page.route('**/api/prices', (route) => route.abort());
  await page.goto('/sluzby/zubne-vyplne/');

  await expect(page.locator('[data-service-price-items] [role="status"]')).toContainText(
    'Ceny sa nepodarilo načítať.',
  );
  await expect(page.getByRole('link', { name: 'Ceny výplní' })).toBeVisible();
});

test('header illustration has the same frame on every service page', async ({ page }) => {
  const sizes = [];
  for (const [url] of services) {
    await page.goto(url);
    const box = await page.locator('.service__image').boundingBox();
    sizes.push(`${Math.round(box.width)}x${Math.round(box.height)}`);
  }
  expect(new Set(sizes).size, sizes.join(', ')).toBe(1);
});

test('header illustration starts at the "Naše služby" link, on a phone right under it', async ({
  page,
  isMobile,
}) => {
  await page.goto('/sluzby/bielenie-zubov/');
  const back = await page.locator('.service__back').boundingBox();
  const image = await page.locator('.service__image').boundingBox();
  const title = await page.locator('.service h1').boundingBox();
  if (isMobile) {
    expect(back.y + back.height).toBeLessThanOrEqual(image.y);
    expect(image.y + image.height).toBeLessThanOrEqual(title.y);
  } else {
    expect(Math.abs(image.y - back.y)).toBeLessThanOrEqual(2);
  }
});

test('service page steps start at the same edge as their title', async ({ page }) => {
  await page.goto('/sluzby/dentalna-hygiena/');
  const part = page.locator('.service-part', { has: page.locator('.service-steps') });
  const title = await part.getByRole('heading', { level: 2 }).boundingBox();
  const step = await part.locator('.service-steps__item').first().boundingBox();
  expect(Math.abs(step.x - title.x)).toBeLessThanOrEqual(1);
});

test('service page opens the booking popup', async ({ page }) => {
  await page.goto('/sluzby/dentalna-hygiena/');
  await page.locator('.service .service__actions [data-modal-open]').click();
  await expect(page.locator('#booking-modal')).toBeVisible();
  await expect(page.locator('#booking-title')).toHaveText('Dohodnúť termín');
});

test('homepage services button leads to the overview', async ({ page }) => {
  await page.goto('/');
  await page.locator('#sluzby').getByRole('link', { name: 'Všetky služby', exact: true }).click();
  await expect(page).toHaveURL(/\/sluzby\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Naše služby');
});

test('hero services button leads to the overview', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Zobraziť naše služby', exact: true }).click();
  await expect(page).toHaveURL(/\/sluzby\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Naše služby');
});

test('services overview lists every service', async ({ page, baseURL }) => {
  const errors = collectErrors(page, baseURL);
  await page.goto('/sluzby/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Naše služby');
  const cards = page.locator('.services__grid a.card--service');
  await expect(cards).toHaveCount(services.length);
  for (const [i, [url]] of services.entries()) await expect(cards.nth(i)).toHaveAttribute('href', url);
  // Every tile has its illustration and a "Zistiť viac" link
  await expect(cards.locator('.card__more')).toHaveCount(services.length);
  for (const more of await cards.locator('.card__more').all()) await expect(more).toHaveText('Zistiť viac');
  const images = cards.locator('.card__image');
  for (let i = 0; i < (await images.count()); i++) await images.nth(i).scrollIntoViewIfNeeded();
  await expect
    .poll(() => images.evaluateAll((imgs) => imgs.filter((img) => !img.complete || !img.naturalWidth).length))
    .toBe(0);
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('services overview tiles are all the same size and nothing sticks out', async ({ page }) => {
  await page.goto('/sluzby/');
  const boxes = await page.locator('.services__grid a.card--service').evaluateAll((cards) =>
    cards.map((card) => {
      const tile = card.getBoundingClientRect();
      const image = card.querySelector('.card__image').getBoundingClientRect();
      const title = card.querySelector('.card__title').getBoundingClientRect();
      return {
        width: Math.round(tile.width),
        height: Math.round(tile.height),
        image: Math.round(image.width),
        inside: image.right <= tile.right && title.right <= image.left,
      };
    }),
  );
  for (const box of boxes) {
    expect(box).toEqual({ ...boxes[0], inside: true });
  }
});

for (const path of ['/sluzby/', '/']) {
  test(`service tile on ${path} shows the gradient ring on hover and stays in place`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'no hover on a phone');
    await page.goto(path);
    const card = page.locator('.services__grid a.card--service').first();
    await card.scrollIntoViewIfNeeded();
    const ring = () =>
      card.evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el, '::after').opacity);
    expect(await ring()).toBe('0');
    await card.hover();
    await expect.poll(ring).toBe('1');
    await expect(card).toHaveCSS('transform', 'none');
  });
}

test('home service cards link to their pages', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('#sluzby .services__grid a.card--service');
  const featured = services.filter(([url]) => url !== '/sluzby/zubne-vyplne/');
  await expect(cards).toHaveCount(featured.length);
  for (const [i, [url]] of featured.entries()) await expect(cards.nth(i)).toHaveAttribute('href', url);
  await cards.getByRole('heading', { name: 'Bielenie zubov' }).click();
  await expect(page).toHaveURL(/\/sluzby\/bielenie-zubov\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bielenie zubov');
});

test.describe('Sluzby submenu', () => {
  for (const start of ['/', '/cennik/', '/sluzby/zubna-chirurgia/']) {
    test(`opens and navigates from ${start}`, async ({ page }) => {
      await page.goto(start);
      await expect(menu(page)).toBeHidden();
      await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
      await toggle(page).click();
      await expect(menu(page)).toBeVisible();
      await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(menu(page).getByRole('link')).toHaveCount(services.length + 1);
      await menu(page).getByRole('link', { name: 'Zubné výplne' }).click();
      await expect(page).toHaveURL(/\/sluzby\/zubne-vyplne\/$/);
    });
  }

  test('"Všetky služby" leads to the overview', async ({ page }) => {
    await page.goto('/');
    await toggle(page).click();
    await menu(page).getByRole('link', { name: 'Všetky služby' }).click();
    await expect(page).toHaveURL(/\/sluzby\/$/);
  });

  test('closes on a second click, Esc and a click outside', async ({ page }) => {
    await page.goto('/');
    await toggle(page).click();
    await toggle(page).click();
    await expect(menu(page)).toBeHidden();

    await toggle(page).click();
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(toggle(page)).toBeFocused();

    await toggle(page).click();
    // Top-left corner of the header: outside the menu at every width (the open list covers the hero on mobile)
    await page.mouse.click(5, 5);
    await expect(menu(page)).toBeHidden();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('closes when keyboard focus leaves it', async ({ page }) => {
    await page.goto('/');
    await toggle(page).click();
    // Toggle + service links + overview link, then focus moves on to "Cennik"
    for (let i = 0; i < services.length + 2; i++) await page.keyboard.press('Tab');
    await expect(page.locator('.nav > a[href="/cennik/"]')).toBeFocused();
    await expect(menu(page)).toBeHidden();
  });
});
