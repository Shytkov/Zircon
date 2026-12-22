import { test, expect } from '@playwright/test';

// Booking popup on the home page: opening, the two steps, validation, phone mask.
// Test phone numbers are made up (0912 345 678) — never use real ones here.

const dialog = (page) => page.locator('#booking-modal');
const form = (page) => page.locator('#booking-form');

const choice = (page, name) => dialog(page).locator('.choice', { hasText: name });

async function openPopup(page) {
  await page.locator('.termin [data-modal-open]').click();
  await expect(dialog(page)).toBeVisible();
}

// Open the popup and pick "Zavolajte mi", the way with the form.
async function openForm(page) {
  await openPopup(page);
  await choice(page, 'Zavolajte mi').click();
  await expect(form(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('opening and closing', () => {
  test('opens from every booking button', async ({ page }) => {
    for (const selector of ['.header [data-modal-open]', '.termin [data-modal-open]']) {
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

test.describe('two steps', () => {
  test('starts with the choice of how to get in touch', async ({ page }) => {
    await openPopup(page);
    await expect(dialog(page).locator('.choice__title')).toHaveText(['Zavolajte mi', 'Zavolať', 'WhatsApp']);
    await expect(page.getByRole('tab')).toHaveCount(0);
    await expect(form(page)).toBeHidden();
    await expect(dialog(page).getByRole('button', { name: 'Späť', exact: true })).toBeHidden();
  });

  test('opens the chosen way and goes back', async ({ page }) => {
    await openPopup(page);
    const back = dialog(page).getByRole('button', { name: 'Späť', exact: true });

    await choice(page, 'Zavolajte mi').click();
    await expect(page.locator('#booking-title')).toHaveText('Zavolajte mi');
    await expect(form(page)).toBeVisible();
    await expect(dialog(page).locator('.choices')).toBeHidden();
    await expect(back).toBeFocused();

    await back.click();
    await expect(page.locator('#booking-title')).toHaveText('Dohodnúť termín');
    await expect(form(page)).toBeHidden();
    await expect(choice(page, 'Zavolajte mi')).toBeFocused();

    await choice(page, 'Zavolať').click();
    await expect(page.locator('#booking-title')).toHaveText('Zavolať');
    await expect(page.locator('#panel-call')).toBeVisible();
    await expect(page.locator('#panel-call a.btn--block')).toHaveAttribute('href', /^tel:\+421\d{9}$/);

    await back.click();
    await choice(page, 'WhatsApp').click();
    await expect(page.locator('#panel-whatsapp')).toBeVisible();
    await expect(page.locator('#panel-whatsapp a.btn--block')).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/421\d{9}$/,
    );
  });

  test('works from the keyboard', async ({ page }) => {
    await openPopup(page);
    await choice(page, 'Zavolať').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#panel-call')).toBeVisible();
    await page.keyboard.press('Enter'); // focus is on "Späť"
    await expect(dialog(page).locator('.choices')).toBeVisible();
  });

  test('starts from the choice again after closing', async ({ page }) => {
    await openPopup(page);
    await choice(page, 'WhatsApp').click();
    await page.keyboard.press('Escape');
    await openPopup(page);
    await expect(page.locator('#booking-title')).toHaveText('Dohodnúť termín');
    await expect(dialog(page).locator('.choices')).toBeVisible();
    await expect(page.locator('#panel-whatsapp')).toBeHidden();
  });
});

test.describe('form validation', () => {
  test('shows Slovak errors and focuses the first bad field', async ({ page }) => {
    await openForm(page);
    await page.getByRole('button', { name: 'Odoslať správu' }).click();

    await expect(form(page).locator('.field__error')).toHaveText([
      'Zadajte, prosím, meno a priezvisko.',
      'Zadajte, prosím, telefónne číslo.',
    ]);
    await expect(form(page).locator('[name="name"]')).toBeFocused();
    await expect(form(page).locator('[name="name"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog(page)).toBeVisible();
  });

  test('errors disappear once fixed', async ({ page }) => {
    await openForm(page);
    await page.getByRole('button', { name: 'Odoslať správu' }).click();

    await form(page).locator('[name="name"]').fill('Ján Testovací');
    await form(page).locator('[name="phone"]').pressSequentially('0912345678');

    await expect(form(page).locator('.field__error')).toHaveCount(0);
    await expect(form(page).locator('[aria-invalid]')).toHaveCount(0);
    // no reference to an error text that is gone
    await expect(form(page).locator('[aria-describedby^="err-"]')).toHaveCount(0);
  });

  test('has no e-mail field', async ({ page }) => {
    await openForm(page);
    await expect(form(page).locator('[name="email"]')).toHaveCount(0);
  });
});

test.describe('phone mask', () => {
  const phone = (page) => form(page).locator('[name="phone"]');

  test('adds +421 on focus and removes it when left empty', async ({ page }) => {
    await openForm(page);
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
      await openForm(page);
      await phone(page).focus();
      await phone(page).pressSequentially(typed);
      await expect(phone(page)).toHaveValue(expected);
    });
  }

  test('pasted number is formatted', async ({ page }) => {
    await openForm(page);
    await phone(page).fill('0912 345 678');
    await expect(phone(page)).toHaveValue('+421 912 345 678');
  });

  test('cannot erase the +421 prefix', async ({ page }) => {
    await openForm(page);
    await phone(page).focus();
    await phone(page).pressSequentially('91');
    for (let i = 0; i < 6; i++) await phone(page).press('Backspace');
    await expect(phone(page)).toHaveValue('+421 ');
  });

  test('editing in the middle keeps the caret in place', async ({ page }) => {
    await openForm(page);
    await phone(page).focus();
    await phone(page).pressSequentially('912345678');
    // caret after "+421 91" → delete "1", type "8"
    await phone(page).evaluate((el) => el.setSelectionRange(7, 7));
    await phone(page).press('Backspace');
    await phone(page).press('8');
    await expect(phone(page)).toHaveValue('+421 982 345 678');
  });

  test('incomplete number shows an error without a real number in it', async ({ page }) => {
    await openForm(page);
    await phone(page).focus();
    await phone(page).pressSequentially('0912 34');
    await form(page).locator('[name="name"]').focus();
    await expect(form(page).locator('.field__error')).toHaveText(
      'Zadajte celé číslo v tvare +421 xxx xxx xxx.',
    );
  });
});

test.describe('"Zavolajte mi" cases', () => {
  test('uses the same chips, "Iné" field and preview as the consultation popup', async ({ page }) => {
    await openForm(page);
    const chip = (name) => form(page).getByRole('button', { name, exact: true });
    const preview = page.locator('#booking-msg');
    await expect(form(page).locator('textarea[name="message"]')).toHaveCount(0);
    await expect(preview).toBeHidden();

    await form(page).locator('[name="name"]').fill('Ján Testovací');
    await chip('Citlivé zuby').click();
    await chip('Iné').click();
    await expect(form(page).locator('[name="other"]')).toBeFocused();
    await form(page).locator('[name="other"]').fill('zub sa mi kýve');

    await expect(preview).toBeVisible();
    await expect(page.locator('#booking-msg-text')).toBeHidden();
    await preview.getByText('Správa, ktorú odošleme klinike').click();
    await expect(page.locator('#booking-msg-text')).toHaveText(
      'Dobrý deň,\nprosím, zavolajte mi.\n\nS čím prichádzam: Citlivé zuby, Iné: zub sa mi kýve\n\n' +
        'Meno: Ján Testovací\nTelefón: —',
    );

    // Closing resets the chips.
    await page.keyboard.press('Escape');
    await openForm(page);
    await expect(chip('Citlivé zuby')).toHaveAttribute('aria-pressed', 'false');
    await expect(form(page).locator('[name="other"]')).toBeHidden();
    await expect(preview).toBeHidden();
  });
});
