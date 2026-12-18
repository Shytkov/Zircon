import { test, expect } from '@playwright/test';

// "Objednať sa na konzultáciu" popup on the home page: name, phone, case chips, "Iné" field,
// preview of the message and sending. /api/booking is intercepted, nothing is e-mailed.
// Test phone numbers are made up (0912 345 678) — never use real ones here.

const dialog = (page) => page.locator('#consult-modal');
const form = (page) => page.locator('#consult-form');
const chip = (page, name) => dialog(page).getByRole('button', { name, exact: true });
const preview = (page) => page.locator('#consult-msg');

async function openPopup(page) {
  await page.locator('.promo [data-consult-open]').click();
  await expect(dialog(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('opens from the promo button, not from "Dohodnúť termín"', async ({ page }) => {
  await openPopup(page);
  await expect(page.locator('#consult-title')).toHaveText('Objednať sa na konzultáciu');
  await expect(page.locator('#booking-modal')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();

  await page.locator('.header [data-modal-open]').click();
  await expect(page.locator('#booking-modal')).toBeVisible();
  await expect(dialog(page)).toBeHidden();
});

test('name and phone come first, then the cases', async ({ page }) => {
  await openPopup(page);
  // Measure all three at once: the popup slides in, so separate reads may catch it mid-way.
  const [name, phone, cases] = await dialog(page).evaluate((d) =>
    ['[name="name"]', '[name="phone"]', '.case'].map((s) => d.querySelector(s).getBoundingClientRect().top),
  );
  expect(name).toBeLessThanOrEqual(phone);
  expect(phone).toBeLessThan(cases);
});

test('chips toggle, "Iné" shows its own field', async ({ page }) => {
  await openPopup(page);
  const other = form(page).locator('[name="other"]');
  await expect(other).toBeHidden();

  await chip(page, 'Bolí ma zub').click();
  await chip(page, 'Citlivé zuby').click();
  await expect(chip(page, 'Bolí ma zub')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Citlivé zuby')).toHaveAttribute('aria-pressed', 'true');
  await chip(page, 'Citlivé zuby').click();
  await expect(chip(page, 'Citlivé zuby')).toHaveAttribute('aria-pressed', 'false');

  await chip(page, 'Iné').click();
  await expect(other).toBeVisible();
  await expect(other).toBeFocused();
  await chip(page, 'Iné').click();
  await expect(other).toBeHidden();
});

test('the preview is collapsed and shows the message being sent', async ({ page }) => {
  await openPopup(page);
  await expect(preview(page)).toBeHidden(); // nothing picked yet

  await form(page).locator('[name="name"]').fill('Ján Testovací');
  await form(page).locator('[name="phone"]').pressSequentially('0912345678');
  await chip(page, 'Bolí ma zub').click();
  await chip(page, 'Iné').click();
  await form(page).locator('[name="other"]').fill('zub sa mi kýve');

  await expect(preview(page)).toBeVisible();
  const text = page.locator('#consult-msg-text');
  await expect(text).toBeHidden(); // collapsed by default
  await preview(page).getByText('Správa, ktorú odošleme klinike').click();
  await expect(text).toBeVisible();
  await expect(text).toHaveText(
    'Dobrý deň,\nchcem sa objednať na konzultáciu.\n\n' +
      'S čím prichádzam: Bolí ma zub, Iné: zub sa mi kýve\n\n' +
      'Meno: Ján Testovací\nTelefón: +421 912 345 678',
  );
});

test('sends the picked cases and thanks the visitor', async ({ page }) => {
  let sent = null;
  await page.route('**/api/booking', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await openPopup(page);
  await form(page).locator('[name="name"]').fill('Ján Testovací');
  await form(page).locator('[name="phone"]').pressSequentially('0912345678');
  await chip(page, 'Chýba mi zub').click();
  await chip(page, 'Iné').click();
  await form(page).locator('[name="other"]').fill('zub sa mi kýve');
  await form(page).getByRole('button', { name: 'Objednať sa' }).click();

  const done = dialog(page).locator('.modal__done');
  await expect(done).toBeVisible();
  await expect(done.getByRole('heading')).toHaveText('Ďakujeme!');
  await expect(done.getByRole('heading')).toBeFocused();
  await expect(form(page)).toBeHidden();
  expect(sent).toEqual({
    name: 'Ján Testovací',
    phone: '+421 912 345 678',
    message:
      'Dobrý deň,\nchcem sa objednať na konzultáciu.\n\nS čím prichádzam: Chýba mi zub, Iné: zub sa mi kýve',
    form: 'konzultacia',
    website: '',
  });

  // Next time it starts empty: no chips, no "Iné" field, no preview.
  await done.getByRole('button', { name: 'Zavrieť' }).click();
  await openPopup(page);
  await expect(form(page)).toBeVisible();
  await expect(form(page).locator('[name="name"]')).toHaveValue('');
  await expect(chip(page, 'Chýba mi zub')).toHaveAttribute('aria-pressed', 'false');
  await expect(form(page).locator('[name="other"]')).toBeHidden();
  await expect(preview(page)).toBeHidden();
});

test('cases are optional, name and phone are not', async ({ page }) => {
  let sent = null;
  await page.route('**/api/booking', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await openPopup(page);
  await form(page).getByRole('button', { name: 'Objednať sa' }).click();
  await expect(form(page).locator('.field__error')).toHaveText([
    'Zadajte, prosím, meno a priezvisko.',
    'Zadajte, prosím, telefónne číslo.',
  ]);
  await expect(form(page).locator('[name="name"]')).toBeFocused();
  expect(sent).toBeNull();

  await form(page).locator('[name="name"]').fill('Ján Testovací');
  await form(page).locator('[name="phone"]').pressSequentially('0912345678');
  await expect(form(page).locator('.field__error')).toHaveCount(0);
  await form(page).getByRole('button', { name: 'Objednať sa' }).click();
  await expect(dialog(page).locator('.modal__done')).toBeVisible();
  expect(sent.message).toBe('Dobrý deň,\nchcem sa objednať na konzultáciu.');
});

test('a failed send keeps the data and shows the clinic phone', async ({ page }) => {
  await page.route('**/api/booking', (route) => route.fulfill({ status: 502, json: { error: 'x' } }));
  await openPopup(page);
  await form(page).locator('[name="name"]').fill('Ján Testovací');
  await form(page).locator('[name="phone"]').pressSequentially('0912345678');
  await chip(page, 'Bolí ma zub').click();
  await form(page).getByRole('button', { name: 'Objednať sa' }).click();

  const error = form(page).locator('.form__error');
  await expect(error).toBeVisible();
  await expect(error.getByRole('link')).toHaveAttribute('href', /^tel:\+421\d{9}$/);
  await expect(form(page).locator('[name="name"]')).toHaveValue('Ján Testovací');
  await expect(chip(page, 'Bolí ma zub')).toHaveAttribute('aria-pressed', 'true');
});

test('the server accepts the consultation form', async ({ request }) => {
  // A valid form is not refused (whether a mail then goes out depends on the admin settings).
  const res = await request.post('/api/booking', {
    data: { name: 'Ján Testovací', phone: '0912345678', message: 'Dobrý deň', form: 'konzultacia' },
  });
  expect(res.status()).not.toBe(400);
});
