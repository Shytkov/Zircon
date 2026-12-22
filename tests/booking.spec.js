import { test, expect } from '@playwright/test';
import { bookingEmail, normalizeMailSettings, validateBooking } from '../lib/booking.js';
import { sendMail } from '../lib/mailer.js';

// Sending the booking form: popup states, /api/booking, the admin "Formulár" tab and the mailer.
// Browser tests intercept /api/booking, so nothing is ever e-mailed. Phone numbers are made up.

const dialog = (page) => page.locator('#booking-modal');
const form = (page) => page.locator('#booking-form');
const submit = (page) => form(page).locator('[type="submit"]');

// Open the popup and pick "Zavolajte mi", the way with the form.
async function openForm(page) {
  await page.locator('.termin [data-modal-open]').click();
  await dialog(page).locator('.choice', { hasText: 'Zavolajte mi' }).click();
  await expect(form(page)).toBeVisible();
}

async function fillValidForm(page) {
  await openForm(page);
  await form(page).locator('[name="name"]').fill('Ján Testovací');
  await form(page).locator('[name="phone"]').pressSequentially('0912345678');
  await form(page).getByRole('button', { name: 'Bolí ma zub', exact: true }).click();
}

test.describe('popup', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('sends the form and thanks the visitor', async ({ page }) => {
    let sent = null;
    let release;
    const answered = new Promise((r) => (release = r));
    await page.route('**/api/booking', async (route) => {
      sent = route.request().postDataJSON();
      await answered; // hold the answer to look at the "sending" state
      await route.fulfill({ json: { ok: true } });
    });

    await fillValidForm(page);
    await submit(page).click();

    await expect(submit(page)).toBeDisabled();
    await expect(submit(page)).toHaveText('Odosielame…');
    await expect(form(page).locator('[name="name"]')).toBeDisabled();
    release();

    const done = page.locator('#booking-done');
    await expect(done).toBeVisible();
    await expect(done.getByRole('heading')).toHaveText('Ďakujeme!');
    await expect(done.getByRole('heading')).toBeFocused();
    await expect(done).toContainText('Vašu správu sme dostali, čoskoro sa vám ozveme.');
    await expect(form(page)).toBeHidden();
    await expect(dialog(page).locator('.choices')).toBeHidden();
    expect(sent).toEqual({
      name: 'Ján Testovací',
      phone: '+421 912 345 678',
      message: 'Dobrý deň,\nprosím, zavolajte mi.\n\nS čím prichádzam: Bolí ma zub',
      form: 'termin',
      website: '',
    });

    // "Zavrieť" closes it; next time the popup starts with an empty form again.
    await done.getByRole('button', { name: 'Zavrieť' }).click();
    await expect(dialog(page)).toBeHidden();
    await page.locator('.termin [data-modal-open]').click();
    await expect(dialog(page).locator('.choices')).toBeVisible();
    await dialog(page).locator('.choice', { hasText: 'Zavolajte mi' }).click();
    await expect(form(page)).toBeVisible();
    await expect(done).toBeHidden();
    await expect(form(page).locator('[name="name"]')).toHaveValue('');
    await expect(submit(page)).toHaveText('Odoslať správu');
  });

  for (const [what, answer] of [
    ['the server fails', (route) => route.fulfill({ status: 502, json: { error: 'x' } })],
    ['the network is down', (route) => route.abort('internetdisconnected')],
  ]) {
    test(`shows an error and keeps the data when ${what}`, async ({ page }) => {
      await page.route('**/api/booking', answer);
      await fillValidForm(page);
      await submit(page).click();

      const error = page.locator('#booking-error');
      await expect(error).toBeVisible();
      await expect(error).toHaveText(
        'Správu sa nepodarilo odoslať. Skúste to znova alebo nám zavolajte na +421 951 486 925.',
      );
      await expect(error.getByRole('link')).toHaveAttribute('href', /^tel:\+421\d{9}$/);
      await expect(form(page).locator('[name="name"]')).toHaveValue('Ján Testovací');
      await expect(form(page).locator('[name="phone"]')).toHaveValue('+421 912 345 678');
      await expect(submit(page)).toBeEnabled();
      await expect(submit(page)).toHaveText('Odoslať správu');

      // A second try that works hides the error.
      await page.unroute('**/api/booking');
      await page.route('**/api/booking', (route) => route.fulfill({ json: { ok: true } }));
      await submit(page).click();
      await expect(page.locator('#booking-done')).toBeVisible();
    });
  }

  test('an invalid form is not sent', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/booking', (route) => {
      calls++;
      return route.fulfill({ json: { ok: true } });
    });
    await openForm(page);
    await submit(page).click();
    await expect(form(page).locator('.field__error').first()).toBeVisible();
    expect(calls).toBe(0);
  });

  test('the spam trap is not visible', async ({ page }) => {
    await openForm(page);
    await expect(form(page).locator('[name="website"]')).not.toBeInViewport();
    await expect(page.getByRole('textbox', { name: 'Nevypĺňajte' })).toHaveCount(0);
  });
});

test.describe('API /api/booking', () => {
  const valid = { name: 'Ján Testovací', phone: '+421 912 345 678', message: '' };

  test('refuses an incomplete form with a Slovak message', async ({ request }) => {
    const cases = [
      [{ ...valid, name: ' ' }, 'Zadajte, prosím, meno a priezvisko.'],
      [{ ...valid, phone: '0912 345' }, 'Zadajte celé číslo v tvare +421 xxx xxx xxx.'],
      [{ ...valid, message: 'a'.repeat(2001) }, 'Správa môže mať najviac 2000 znakov.'],
    ];
    for (const [data, error] of cases) {
      const res = await request.post('/api/booking', { data });
      expect(res.status(), JSON.stringify(data).slice(0, 80)).toBe(400);
      expect((await res.json()).error).toBe(error);
    }
    const garbage = await request.post('/api/booking', {
      data: 'not json',
      headers: { 'content-type': 'text/plain' },
    });
    expect(garbage.status()).toBe(400);
  });

  test('quietly drops what the spam trap caught', async ({ request }) => {
    const res = await request.post('/api/booking', { data: { website: 'http://spam.example' } });
    expect(res.status()).toBe(200);
  });
});

test.describe('API /api/mail-settings', () => {
  test('is closed without the password, both ways', async ({ request }) => {
    expect((await request.get('/api/mail-settings')).status()).toBe(401);
    expect((await request.put('/api/mail-settings', { data: { to: 'a@example.sk' } })).status()).toBe(401);
  });

  test('gives the address to the admin and refuses a wrong one', async ({ request }) => {
    const headers = { authorization: 'Bearer admin' };
    const res = await request.get('/api/mail-settings', { headers });
    expect(res.status()).toBe(200);
    expect(typeof (await res.json()).to).toBe('string');
    const bad = await request.put('/api/mail-settings', { headers, data: { to: 'not-an-address' } });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).error).toBe('Zadajte platnú e-mailovú adresu.');
  });
});

test.describe('admin "Formulár" tab', () => {
  let saved;

  test.beforeEach(async ({ page }) => {
    saved = null;
    await page.route('**/api/mail-settings*', (route) => {
      const req = route.request();
      if (req.method() === 'GET') return route.fulfill({ json: { to: 'recepcia@example.sk' } });
      saved = { body: req.postDataJSON(), auth: req.headers().authorization };
      return route.fulfill({ json: { ...saved.body, updatedAt: new Date().toISOString() } });
    });
    await page.goto('/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    await expect(page.locator('#editor')).toBeVisible();
    await page.getByRole('tab', { name: 'Formulár' }).click();
  });

  const field = (page) =>
    page.getByRole('textbox', { name: 'E-mail, na ktorý posielame správy z formulára' });

  test('shows the saved address and keeps the tab on reload', async ({ page }) => {
    await expect(page.locator('#panel-mail')).toBeVisible();
    await expect(field(page)).toHaveValue('recepcia@example.sk');
    await expect(page).toHaveURL(/#formular$/);
    await page.reload();
    await expect(page.locator('#panel-mail')).toBeVisible();
  });

  test('refuses a wrong address and saves a good one', async ({ page }) => {
    await field(page).fill('recepcia@');
    await page.locator('#save').click();
    await expect(page.locator('#status')).toHaveText('Opravte zvýraznené polia');
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
    expect(saved).toBeNull();

    await field(page).fill('  objednavky@example.sk ');
    await expect(field(page)).not.toHaveAttribute('aria-invalid');
    await page.locator('#save').click();
    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    expect(saved).toEqual({ body: { to: 'objednavky@example.sk' }, auth: 'Bearer admin' });
  });
});

test.describe('server code', () => {
  test('validateBooking tidies the input', () => {
    expect(
      validateBooking({
        name: '  Ján\nTestovací ',
        phone: '0912345678',
        message: ' Ahoj\r\nsvet ',
      }),
    ).toEqual({ name: 'Ján Testovací', phone: '+421 912 345 678', message: 'Ahoj\nsvet', form: 'termin' });
    expect(validateBooking({ name: 'Ján', phone: '0912345678', form: 'konzultacia' }).form).toBe(
      'konzultacia',
    );
    expect(validateBooking({ name: 'Ján', phone: '0912345678', form: '<b>x</b>' }).form).toBe('termin');
    expect(validateBooking({ name: 'Ján', phone: '00421 912 345 678' }).phone).toBe('+421 912 345 678');
  });

  test('normalizeMailSettings allows an empty address', () => {
    expect(normalizeMailSettings({ to: ' ' }).to).toBe('');
    expect(normalizeMailSettings({ to: 'a@example.sk' }).to).toBe('a@example.sk');
    expect(() => normalizeMailSettings({ to: 'a@b' })).toThrow('Zadajte platnú e-mailovú adresu.');
  });

  test('bookingEmail lists the details', () => {
    const mail = bookingEmail(
      { name: 'Ján Testovací', phone: '+421 912 345 678', message: '' },
      new Date('2026-12-16T09:05:00Z'),
    );
    expect(mail.subject).toBe('Dopyt z webu – Ján Testovací');
    expect(mail.text).toContain('Telefón: +421 912 345 678');
    expect(mail.text).toContain('Správa:\n—');
    expect(mail.text).toContain('10:05');
    expect(mail.text).toContain('formulára „Dohodnúť termín“');
  });

  test('bookingEmail names the consultation form', () => {
    const mail = bookingEmail({
      name: 'Ján Testovací',
      phone: '+421 912 345 678',
      message: 'Dobrý deň,\nchcem sa objednať na konzultáciu.',
      form: 'konzultacia',
    });
    expect(mail.subject).toBe('Konzultácia z webu – Ján Testovací');
    expect(mail.text).toContain('formulára „Objednať sa na konzultáciu“');
    expect(mail.text).toContain('Správa:\nDobrý deň,\nchcem sa objednať na konzultáciu.');
  });

  test.describe('sendMail', () => {
    const env = { ...process.env };
    const realFetch = globalThis.fetch;
    test.afterEach(() => {
      process.env = { ...env };
      globalThis.fetch = realFetch;
    });

    test('posts to Resend with the key and the sender', async () => {
      process.env.RESEND_API_KEY = 're_test_123';
      process.env.MAIL_FROM = 'Zircon web <formular@example.sk>';
      let call;
      globalThis.fetch = async (url, init) => {
        call = { url, init };
        return Response.json({ id: 'abc' });
      };
      await sendMail({ to: 'recepcia@example.sk', subject: 'S', text: 'T' });
      expect(call.url).toBe('https://api.resend.com/emails');
      expect(call.init.headers.authorization).toBe('Bearer re_test_123');
      expect(JSON.parse(call.init.body)).toEqual({
        from: 'Zircon web <formular@example.sk>',
        to: ['recepcia@example.sk'],
        subject: 'S',
        text: 'T',
      });
    });

    test('throws when Resend refuses', async () => {
      process.env.RESEND_API_KEY = 're_test_123';
      globalThis.fetch = async () => Response.json({ message: 'Domain not verified' }, { status: 403 });
      await expect(sendMail({ to: 'a@example.sk', subject: 'S', text: 'T' })).rejects.toThrow(
        'Resend 403: Domain not verified',
      );
    });

    test('on Vercel without a key it fails instead of pretending', async () => {
      delete process.env.RESEND_API_KEY;
      process.env.VERCEL = '1';
      await expect(sendMail({ to: 'a@example.sk', subject: 'S', text: 'T' })).rejects.toThrow(
        'RESEND_API_KEY is not set',
      );
    });
  });
});
