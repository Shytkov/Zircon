import { test, expect } from '@playwright/test';
import { normalizeReviews } from '../lib/reviews.js';

// Patient reviews: a carousel in the Benefits section on the home page, filled from /api/reviews and
// edited on the admin's "Recenzie" section. Saving is intercepted, so tests never change local data.

const REVIEWS = [
  { text: 'Prvá ukážková recenzia.', name: 'Anna Prvá' },
  { text: 'Druhá ukážková recenzia, o niečo dlhšia ako prvá.', name: 'Boris Druhý' },
  { text: 'Tretia.', name: 'Cyril Tretí' },
];

const mockReviews = (page, reviews = REVIEWS) =>
  page.route('**/api/reviews*', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: { reviews } }) : route.fallback(),
  );

test.describe('home page carousel', () => {
  const carousel = (page) => page.locator('#recenzie .reviews');
  const active = (page) => carousel(page).locator('.reviews__slide.is-active');

  test('shows the reviews from the admin, one at a time', async ({ page }) => {
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await expect(carousel(page).locator('.reviews__slide')).toHaveCount(3);
    await expect(active(page)).toHaveCount(1);
    await expect(active(page).locator('blockquote')).toHaveText(REVIEWS[0].text);
    await expect(active(page).locator('.signature')).toHaveText(REVIEWS[0].name);
    await expect(carousel(page).locator('.reviews__dot')).toHaveCount(3);
  });

  test('shows stars and how long ago, like Google', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-15T12:00:00'));
    await mockReviews(page, [
      { ...REVIEWS[0], rating: 4, date: '2026-09' },
      { ...REVIEWS[1], rating: 5, date: '2024-11' },
      { ...REVIEWS[2], rating: 5, date: '2025-12' },
    ]);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await expect(active(page).locator('.reviews__avatar')).toHaveText('A');
    await expect(active(page).getByRole('img', { name: 'Hodnotenie 4 z 5' })).toBeVisible();
    await expect(active(page).locator('.reviews__stars svg.is-empty')).toHaveCount(1);
    await expect(active(page).locator('time')).toHaveText('pred 3 mesiacmi');
    await expect(active(page).locator('time')).toHaveAttribute('datetime', '2026-09');

    await page.getByRole('button', { name: 'Recenzia 2' }).click();
    await expect(active(page).locator('time')).toHaveText('pred 2 rokmi');
    await page.getByRole('button', { name: 'Recenzia 3' }).click();
    await expect(active(page).locator('time')).toHaveText('pred rokom');
  });

  test('a review without stars and date has only the name and text', async ({ page }) => {
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await expect(active(page).locator('.signature')).toHaveText(REVIEWS[0].name);
    await expect(carousel(page).locator('.reviews__meta')).toHaveCount(0);
  });

  test('a long review is cut and opens with "Čítať ďalej"', async ({ page }) => {
    await page.clock.install();
    const long = {
      text: 'Veľmi dlhá ukážková recenzia, ktorá sa nezmestí do niekoľkých riadkov. '.repeat(8),
      name: 'Dana Dlhá',
    };
    await mockReviews(page, [long, REVIEWS[0]]);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    const more = active(page).getByRole('button', { name: 'Čítať ďalej' });
    await expect(more).toBeVisible();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    const quote = active(page).locator('blockquote');
    const cut = await quote.evaluate((el) => el.clientHeight);

    await more.click();
    const less = active(page).getByRole('button', { name: 'Zobraziť menej' });
    await expect(less).toHaveAttribute('aria-expanded', 'true');
    expect(await quote.evaluate((el) => el.clientHeight)).toBeGreaterThan(cut);
    // An opened review stays until the visitor moves on, even with the pointer and focus gone.
    await page.mouse.move(0, 0);
    await page.locator('body').evaluate((b) => b.ownerDocument.activeElement.blur());
    await page.clock.runFor(15000);
    await expect(active(page).locator('.signature')).toHaveText('Dana Dlhá');

    // Another review closes it again.
    await page.getByRole('button', { name: 'Recenzia 2' }).click();
    await page.getByRole('button', { name: 'Recenzia 1' }).click();
    await expect(active(page).getByRole('button', { name: 'Čítať ďalej' })).toBeVisible();
  });

  test('a short review has no "Čítať ďalej"', async ({ page }) => {
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await expect(carousel(page).locator('.reviews__more:visible')).toHaveCount(0);
  });

  test('dots switch the review, there are no arrows', async ({ page }) => {
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await expect(carousel(page).locator('.reviews__arrow')).toHaveCount(0);

    await page.getByRole('button', { name: 'Recenzia 2' }).click();
    await expect(active(page).locator('.signature')).toHaveText('Boris Druhý');
    await expect(page.getByRole('button', { name: 'Recenzia 2' })).toHaveAttribute('aria-current', 'true');

    await page.getByRole('button', { name: 'Recenzia 3' }).click();
    await expect(active(page).locator('.signature')).toHaveText('Cyril Tretí');
    await page.getByRole('button', { name: 'Recenzia 1' }).click();
    await expect(active(page).locator('.signature')).toHaveText('Anna Prvá');
  });

  test('changes on its own every 7 seconds', async ({ page }) => {
    await page.clock.install();
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');

    await page.clock.runFor(7100);
    await expect(active(page).locator('.signature')).toHaveText('Boris Druhý');
    await page.clock.runFor(7000);
    await expect(active(page).locator('.signature')).toHaveText('Cyril Tretí');
  });

  test('stops under the pointer and with keyboard focus', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no hover on touch screens');
    await page.clock.install();
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');

    await carousel(page).locator('.reviews__track').hover();
    await page.clock.runFor(15000);
    await expect(active(page).locator('.signature')).toHaveText('Anna Prvá');

    await page.mouse.move(0, 0);
    await page.getByRole('button', { name: 'Recenzia 1' }).focus();
    await page.clock.runFor(15000);
    await expect(active(page).locator('.signature')).toHaveText('Anna Prvá');
  });

  test('a swipe switches the review', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch only');
    await mockReviews(page);
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await carousel(page).scrollIntoViewIfNeeded();
    const swipe = (fromX, toX) =>
      carousel(page).evaluate(
        (el, [a, b]) => {
          const w = el.ownerDocument.defaultView;
          const r = el.getBoundingClientRect();
          const y = r.top + r.height / 2;
          const touch = (x) => new w.Touch({ identifier: 1, target: el, clientX: r.left + x, clientY: y });
          el.dispatchEvent(new w.TouchEvent('touchstart', { touches: [touch(a)], bubbles: true }));
          el.dispatchEvent(new w.TouchEvent('touchend', { changedTouches: [touch(b)], bubbles: true }));
        },
        [fromX, toX],
      );
    await swipe(250, 100);
    await expect(active(page).locator('.signature')).toHaveText('Boris Druhý');
    await swipe(100, 250);
    await expect(active(page).locator('.signature')).toHaveText('Anna Prvá');
  });

  test('one review: no dots', async ({ page }) => {
    await mockReviews(page, REVIEWS.slice(0, 1));
    await page.goto('/');
    await expect(carousel(page)).toHaveAttribute('data-loaded', '');
    await expect(active(page).locator('.signature')).toHaveText('Anna Prvá');
    await expect(carousel(page).locator('.reviews__nav')).toBeHidden();
  });

  test('keeps the review from the HTML when the request fails', async ({ page }) => {
    await page.route('**/api/reviews*', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    await expect(active(page).locator('.signature')).toHaveText('Pavel Shytkov');
    await expect(carousel(page)).not.toHaveAttribute('data-loaded');
    await expect(carousel(page).locator('.reviews__nav')).toBeHidden();
  });
});

test.describe('API', () => {
  const auth = { authorization: 'Bearer admin' };

  test('serves a list of reviews', async ({ request }) => {
    const res = await request.get('/api/reviews');
    expect(res.ok()).toBe(true);
    expect(Array.isArray((await res.json()).reviews)).toBe(true);
  });

  test('refuses to save without the password', async ({ request }) => {
    const res = await request.put('/api/reviews', { data: { reviews: REVIEWS } });
    expect(res.status()).toBe(401);
  });

  test('refuses half-filled or too long reviews, bad stars or dates', async ({ request }) => {
    const bad = [
      [{ text: 'Text bez mena', name: '' }],
      [{ text: '', name: 'Meno bez textu' }],
      [{ text: 'x'.repeat(601), name: 'Meno' }],
      [{ text: 'Text', name: 'Meno', rating: 6 }],
      [{ text: 'Text', name: 'Meno', rating: 4.5 }],
      [{ text: 'Text', name: 'Meno', rating: '5' }],
      [{ text: 'Text', name: 'Meno', date: '2026-13' }],
      [{ text: 'Text', name: 'Meno', date: 'september 2026' }],
      'nie je zoznam',
    ];
    for (const reviews of bad) {
      const res = await request.put('/api/reviews', { headers: auth, data: { reviews } });
      expect(res.status(), JSON.stringify(reviews).slice(0, 80)).toBe(400);
    }
  });
});

test('keeps stars and date only when they are set', () => {
  const { reviews } = normalizeReviews({
    reviews: [
      { text: 'Prvá', name: 'Anna', rating: 4, date: '2026-09' },
      { text: 'Druhá', name: 'Boris', rating: null, date: '' },
    ],
  });
  expect(reviews).toEqual([
    { text: 'Prvá', name: 'Anna', rating: 4, date: '2026-09' },
    { text: 'Druhá', name: 'Boris' },
  ]);
});

test.describe('admin', () => {
  let saved;

  test.beforeEach(async ({ page }) => {
    saved = null;
    await page.clock.setFixedTime(new Date('2026-12-15T12:00:00'));
    await mockReviews(page, [{ ...REVIEWS[0], rating: 4, date: '2026-09' }, REVIEWS[1]]);
    await page.route('**/api/reviews', (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      saved = route.request().postDataJSON();
      return route.fulfill({ json: { ...saved, updatedAt: new Date().toISOString() } });
    });
    await page.goto('/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    await expect(page.locator('#editor')).toBeVisible();
    await page.getByRole('tab', { name: 'Recenzie' }).click();
  });

  const cards = (page) => page.locator('#reviews .review');

  test('sidebar opens the section, its title, link and URL', async ({ page }) => {
    await expect(page.locator('#panel-reviews')).toBeVisible();
    await expect(page.locator('#section-title')).toHaveText('Recenzie');
    await expect(page.locator('#view')).toHaveAttribute('href', '/#recenzie');
    await expect(page).toHaveURL(/#recenzie$/);

    await page.getByRole('tab', { name: 'Recenzie' }).press('ArrowUp');
    await expect(page.getByRole('tab', { name: 'Formulár' })).toBeFocused();
    await expect(page.locator('#section-title')).toHaveText('Formulár');
    await page.getByRole('tab', { name: 'Formulár' }).press('ArrowDown');
    await expect(page.locator('#panel-reviews')).toBeVisible();
  });

  test('shows the saved reviews', async ({ page }) => {
    await expect(cards(page)).toHaveCount(2);
    await expect(cards(page).nth(0).getByRole('heading')).toHaveText('Recenzia 1');
    await expect(cards(page).nth(0).getByLabel('Text recenzie')).toHaveValue(REVIEWS[0].text);
    await expect(cards(page).nth(1).getByLabel('Meno (podpis)')).toHaveValue(REVIEWS[1].name);
    await expect(cards(page).nth(0).getByRole('combobox', { name: 'Hodnotenie' })).toHaveText('4 ★★★★');
    await expect(cards(page).nth(0).getByRole('combobox', { name: 'Dátum' })).toHaveText('september 2026');
    await expect(cards(page).nth(1).getByRole('combobox', { name: 'Hodnotenie' })).toHaveText(
      'Bez hodnotenia',
    );
    await expect(cards(page).nth(1).getByRole('combobox', { name: 'Dátum' })).toHaveText('Bez dátumu');
    await expect(page.locator('#save')).toBeDisabled();
  });

  test('stars and date are chosen from a list and saved', async ({ page }) => {
    const card = cards(page).nth(1);
    await card.getByRole('combobox', { name: 'Hodnotenie' }).click();
    await card.getByRole('option', { name: '3 ★★★' }).click();
    await expect(page.locator('#status')).toHaveText('Neuložené zmeny');
    await card.getByRole('combobox', { name: 'Dátum' }).click();
    await card.getByRole('option', { name: 'jún 2025' }).click();
    await page.locator('#save').click();

    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    expect(saved.reviews[1]).toEqual({ ...REVIEWS[1], rating: 3, date: '2025-06' });
    expect(saved.reviews[0]).toEqual({ ...REVIEWS[0], rating: 4, date: '2026-09' });
  });

  test('a half-filled review is not saved', async ({ page }) => {
    await page.getByRole('button', { name: 'Pridať recenziu' }).click();
    const card = cards(page).nth(2);
    await expect(card.getByLabel('Text recenzie')).toBeFocused();
    await card.getByLabel('Text recenzie').fill('Nová recenzia bez mena');
    await page.locator('#save').click();

    await expect(card.getByLabel('Meno (podpis)')).toHaveAttribute('aria-invalid', 'true');
    await expect(card.getByLabel('Meno (podpis)')).toBeFocused();
    await expect(page.locator('#status')).toHaveText('Opravte zvýraznené polia');
    expect(saved).toBeNull();

    await card.getByLabel('Meno (podpis)').fill('Dana Nová');
    await expect(card.getByLabel('Meno (podpis)')).not.toHaveAttribute('aria-invalid');
  });

  test('adds, removes and saves reviews', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    await cards(page).nth(0).getByRole('button', { name: 'Odstrániť recenziu' }).click();
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).nth(0).getByRole('heading')).toHaveText('Recenzia 1');

    await page.getByRole('button', { name: 'Pridať recenziu' }).click();
    // A new review starts with five stars and this month.
    await expect(cards(page).nth(1).getByRole('combobox', { name: 'Hodnotenie' })).toHaveText('5 ★★★★★');
    await expect(cards(page).nth(1).getByRole('combobox', { name: 'Dátum' })).toHaveText('december 2026');
    await cards(page).nth(1).getByLabel('Text recenzie').fill('  Nová   recenzia. ');
    await cards(page).nth(1).getByLabel('Meno (podpis)').fill('Dana Nová');
    // An empty card is simply dropped.
    await page.getByRole('button', { name: 'Pridať recenziu' }).click();
    await expect(page.locator('#status')).toHaveText('Neuložené zmeny');
    await page.locator('#save').click();

    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    expect(saved).toEqual({
      reviews: [REVIEWS[1], { text: '  Nová   recenzia. ', name: 'Dana Nová', rating: 5, date: '2026-12' }],
    });
  });
});
