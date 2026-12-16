import { test, expect } from '@playwright/test';

// Booking popup on the home page: opening, tabs, validation, phone mask.
// Test phone numbers are made up (0912 345 678) — never use real ones here.

const dialog = (page) => page.locator('#booking-modal');
const form = (page) => page.locator('#booking-form');

async function openPopup(page) {
  await page.locator('.termin [data-modal-open]').click();
  await expect(dialog(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('opening and closing', () => {
  test('opens from both booking buttons', async ({ page }) => {
    for (const selector of ['.termin [data-modal-open]', '.promo [data-modal-open]']) {
      await page.locator(selector).click();
      await expect(dialog(page)).toBeVisible();
      await expect(page.locator('#booking-title')).toHaveText('Dohodnúť termín');
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toBeHidden();
    }
  });

  test('closes with the × button', async ({ page }) => {
    await openPopup(page);
    await page.getByRole('button', { name: 'Zavrieť' }).click();
    await expect(dialog(page)).toBeHidden();
  });

  test('closes on a click outside the box', async ({ page }) => {
    await openPopup(page);
    await page.mouse.click(5, 5);
    await expect(dialog(page)).toBeHidden();
  });

  test('does not jump to #kontakt', async ({ page }) => {
    await openPopup(page);
    expect(new URL(page.url()).hash).toBe('');
  });
});

test.describe('tabs', () => {
  test('opens on "Zavolajte mi" with the form', async ({ page }) => {
    await openPopup(page);
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveText(['Zavolajte mi', 'Zavolať', 'WhatsApp']);
    await expect(page.getByRole('tab', { name: 'Zavolajte mi' })).toHaveAttribute('aria-selected', 'true');
    await expect(form(page)).toBeVisible();
  });

  test('switches panels by click', async ({ page }) => {
    await openPopup(page);

    await page.getByRole('tab', { name: 'Zavolať' }).click();
    await expect(page.locator('#panel-call')).toBeVisible();
    await expect(form(page)).toBeHidden();
    await expect(page.locator('#panel-call a.modal__submit')).toHaveAttribute('href', /^tel:\+421\d{9}$/);

    await page.getByRole('tab', { name: 'WhatsApp' }).click();
    await expect(page.locator('#panel-whatsapp')).toBeVisible();
    await expect(page.locator('#panel-whatsapp a.modal__submit')).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/421\d{9}$/,
    );
  });

  test('switches with arrow keys', async ({ page }) => {
    await openPopup(page);
    await page.getByRole('tab', { name: 'Zavolajte mi' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Zavolať' })).toBeFocused();
    await expect(page.locator('#panel-call')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'WhatsApp' })).toHaveAttribute('aria-selected', 'true');
  });

  test('returns to the first tab after closing', async ({ page }) => {
    await openPopup(page);
    await page.getByRole('tab', { name: 'WhatsApp' }).click();
    await page.keyboard.press('Escape');
    await openPopup(page);
    await expect(page.getByRole('tab', { name: 'Zavolajte mi' })).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('form validation', () => {
  test('shows Slovak errors and focuses the first bad field', async ({ page }) => {
    await openPopup(page);
    await page.getByRole('button', { name: 'Odoslať správu' }).click();

    await expect(form(page).locator('.field__error')).toHaveText([
      'Zadajte, prosím, meno a priezvisko.',
      'Zadajte, prosím, telefónne číslo.',
      'Na odoslanie potrebujeme váš súhlas.',
    ]);
    await expect(form(page).locator('[name="name"]')).toBeFocused();
    await expect(form(page).locator('[name="name"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog(page)).toBeVisible();
  });

  test('errors disappear once fixed', async ({ page }) => {
    await openPopup(page);
    await page.getByRole('button', { name: 'Odoslať správu' }).click();

    await form(page).locator('[name="name"]').fill('Ján Testovací');
    await form(page).locator('[name="phone"]').pressSequentially('0912345678');
    await form(page).locator('[name="consent"]').check();

    await expect(form(page).locator('.field__error')).toHaveCount(0);
    await expect(form(page).locator('[aria-invalid]')).toHaveCount(0);
  });

  test('valid form closes the popup and resets it', async ({ page }) => {
    await openPopup(page);
    await form(page).locator('[name="name"]').fill('Ján Testovací');
    await form(page).locator('[name="phone"]').pressSequentially('0912345678');
    await form(page).locator('[name="consent"]').check();
    await page.getByRole('button', { name: 'Odoslať správu' }).click();

    await expect(dialog(page)).toBeHidden();
    await openPopup(page);
    await expect(form(page).locator('[name="name"]')).toHaveValue('');
  });

  test('has no e-mail field', async ({ page }) => {
    await openPopup(page);
    await expect(form(page).locator('[name="email"]')).toHaveCount(0);
  });
});

test.describe('phone mask', () => {
  const phone = (page) => form(page).locator('[name="phone"]');

  test('adds +421 on focus and removes it when left empty', async ({ page }) => {
    await openPopup(page);
    await phone(page).focus();
    await expect(phone(page)).toHaveValue('+421 ');
    await form(page).locator('[name="name"]').focus();
    await expect(phone(page)).toHaveValue('');
  });

  for (const [typed, expected] of [
    ['0912345678', '+421 912 345 678'],
    ['912345678', '+421 912 345 678'],
    ['+421912345678', '+421 912 345 678'],
    ['00421 912 345 678', '+421 912 345 678'],
    ['0912345678999', '+421 912 345 678'],
    ['9a1b2', '+421 912'],
  ]) {
    test(`"${typed}" becomes "${expected}"`, async ({ page }) => {
      await openPopup(page);
      await phone(page).focus();
      await phone(page).pressSequentially(typed);
      await expect(phone(page)).toHaveValue(expected);
    });
  }

  test('pasted number is formatted', async ({ page }) => {
    await openPopup(page);
    await phone(page).fill('0912 345 678');
    await expect(phone(page)).toHaveValue('+421 912 345 678');
  });

  test('cannot erase the +421 prefix', async ({ page }) => {
    await openPopup(page);
    await phone(page).focus();
    await phone(page).pressSequentially('91');
    for (let i = 0; i < 6; i++) await phone(page).press('Backspace');
    await expect(phone(page)).toHaveValue('+421 ');
  });

  test('editing in the middle keeps the caret in place', async ({ page }) => {
    await openPopup(page);
    await phone(page).focus();
    await phone(page).pressSequentially('912345678');
    // caret after "+421 91" → delete "1", type "8"
    await phone(page).evaluate((el) => el.setSelectionRange(7, 7));
    await phone(page).press('Backspace');
    await phone(page).press('8');
    await expect(phone(page)).toHaveValue('+421 982 345 678');
  });

  test('incomplete number shows an error without a real number in it', async ({ page }) => {
    await openPopup(page);
    await phone(page).focus();
    await phone(page).pressSequentially('0912 34');
    await form(page).locator('[name="name"]').focus();
    await expect(form(page).locator('.field__error')).toHaveText(
      'Zadajte celé číslo v tvare +421 xxx xxx xxx.',
    );
  });
});
