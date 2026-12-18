import { test, expect } from '@playwright/test';
import { formatPhone, normalizeContacts } from '../lib/contacts.js';

// The clinic's contacts: edited in the admin ("Kontakty"), served by /api/contacts and put into
// every page by contacts.js. Pages and saving are intercepted in the browser, so tests never
// change the local data file.

const CONTACTS = {
  phone: '+421 912 345 678',
  email: 'test@example.sk',
  street: 'Hlavná 1',
  zip: '040 01',
  city: 'Košice',
  facebook: '',
  instagram: 'https://www.instagram.com/test/',
};

const mockContacts = (page, data = CONTACTS) =>
  page.route('**/api/contacts*', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: data }) : route.fallback(),
  );

test.describe('pages', () => {
  test('home page shows the contacts from the admin', async ({ page }) => {
    await mockContacts(page);
    await page.goto('/');
    const header = page.locator('.header__phone');
    await expect(header).toHaveAttribute('href', 'tel:+421912345678');
    await expect(header).toHaveText('+421 912 345 678');
    await expect(header.locator('svg')).toHaveCount(1); // the icon stays

    const contact = page.locator('#kontakt');
    await expect(contact.locator('.contact__phone')).toHaveText('+421 912 345 678');
    await expect(contact.getByRole('link', { name: 'test@example.sk' })).toHaveAttribute(
      'href',
      'mailto:test@example.sk',
    );
    const address = contact
      .locator('.contact__item')
      .filter({ has: page.locator('[data-contact="street"]') });
    await expect(address).toContainText('Hlavná 1');
    await expect(address).toContainText('040 01 Košice');
    await expect(contact.getByRole('link', { name: 'Navigovať' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=Zubna+ambulanci%C3%A1+ZIRCON,+Hlavn%C3%A1+1,+040+01+Ko%C5%A1ice',
    );
    // The map stays on the clinic's Google listing, only its title follows the address
    await expect(contact.locator('iframe')).toHaveAttribute('src', /cid=5264130212068405727/);
    await expect(contact.locator('iframe')).toHaveAttribute(
      'title',
      'Mapa – Zircon, Hlavná 1, 040 01 Košice',
    );
    await expect(contact.locator('.contact__place')).toContainText('Hlavná 1, Košice');
    await expect(contact.getByRole('link', { name: 'Otvoriť v Mapách Google' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps?cid=5264130212068405727',
    );
    // Empty Facebook hides its icon, Instagram points at the new link
    await expect(contact.getByRole('link', { name: 'Facebook' })).toBeHidden();
    await expect(contact.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/test/',
    );

    const footer = page.locator('.footer__contact');
    await expect(footer.locator('a[href^="tel:"]')).toHaveText('+421 912 345 678');
    await expect(footer.locator('a[href^="mailto:"]')).toHaveText('test@example.sk');
    await expect(footer).toContainText('Hlavná 1, 040 01 Košice');
  });

  test('popup uses the same number for calls and WhatsApp', async ({ page }) => {
    await mockContacts(page);
    await page.goto('/');
    await expect(page.locator('.header__phone')).toHaveText('+421 912 345 678');
    const dialog = page.locator('dialog');
    await expect(dialog.locator('#booking-error a')).toHaveAttribute('href', 'tel:+421912345678');
    await expect(dialog.locator('#panel-call .tabs__phone')).toHaveText('+421 912 345 678');
    await expect(dialog.locator('#panel-call .modal__submit')).toHaveAttribute('href', 'tel:+421912345678');
    await expect(dialog.locator('#panel-call .modal__submit')).toHaveText('Zavolať');
    await expect(dialog.locator('#panel-whatsapp .tabs__phone')).toHaveText('+421 912 345 678');
    await expect(dialog.locator('#panel-whatsapp .modal__submit')).toHaveAttribute(
      'href',
      'https://wa.me/421912345678',
    );
  });

  test('without both social links the row keeps only Google Maps', async ({ page }) => {
    await mockContacts(page, { ...CONTACTS, instagram: '' });
    await page.goto('/');
    await expect(page.locator('.header__phone')).toHaveText('+421 912 345 678');
    const social = page.locator('.contact__social');
    await expect(social.getByRole('link', { name: 'Instagram' })).toBeHidden();
    await expect(social.getByRole('link', { name: 'Google Mapy' })).toBeVisible();
    await expect(social.locator('xpath=ancestor::li')).toBeVisible();
  });

  for (const path of ['/cennik/', '/sluzby/', '/sluzby/zubna-chirurgia/']) {
    test(`${path} shows the contacts from the admin`, async ({ page }) => {
      await mockContacts(page);
      await page.goto(path);
      await expect(page.locator('.header__phone')).toHaveText('+421 912 345 678');
      const footer = page.locator('.footer__contact');
      await expect(footer.locator('a[href^="tel:"]')).toHaveAttribute('href', 'tel:+421912345678');
      await expect(footer).toContainText('Hlavná 1, 040 01 Košice');
    });
  }

  test('keeps the contacts from the HTML when the request fails', async ({ page }) => {
    await page.route('**/api/contacts*', (route) => route.fulfill({ status: 500, json: {} }));
    const failed = page.waitForResponse('**/api/contacts*');
    await page.goto('/');
    await failed;
    await expect(page.locator('.header__phone')).toHaveText('+421 951 486 925');
    await expect(page.locator('.footer__contact')).toContainText('Rožňavská 605/15');
    await expect(page.locator('#kontakt').getByRole('link', { name: 'Facebook' })).toBeVisible();
  });

  test('price list error names the phone from the admin', async ({ page }) => {
    await mockContacts(page);
    const contacts = page.waitForResponse('**/api/contacts*');
    await page.route('**/api/prices*', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/cennik/');
    await contacts;
    await expect(page.locator('.header__phone')).toHaveText('+421 912 345 678');
    // The error appears after the contacts arrived or before: both name a phone of the clinic.
    await expect(page.locator('.pricing__empty')).toContainText(
      /Zavolajte nám prosím na \+421 \d{3} \d{3} \d{3}\./,
    );
  });
});

test.describe('API', () => {
  const auth = { authorization: 'Bearer admin' };

  test('serves the contacts', async ({ request }) => {
    const res = await request.get('/api/contacts');
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.phone).toMatch(/^\+421 \d{3} \d{3} \d{3}$/);
    expect(data.street).toBeTruthy();
  });

  test('refuses to save without the password', async ({ request }) => {
    const res = await request.put('/api/contacts', { data: CONTACTS });
    expect(res.status()).toBe(401);
  });

  test('refuses wrong contacts with a Slovak message', async ({ request }) => {
    const res = await request.put('/api/contacts', { headers: auth, data: { ...CONTACTS, phone: '123' } });
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBe('Telefón: zadajte slovenské číslo v tvare +421 xxx xxx xxx');
  });
});

test.describe('admin "Kontakty" tab', () => {
  let saved;

  test.beforeEach(async ({ page }) => {
    saved = null;
    await mockContacts(page);
    await page.route('**/api/contacts', (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      saved = route.request().postDataJSON();
      return route.fulfill({ json: { ...normalizeContacts(saved) } });
    });
    await page.goto('/admin/');
    await page.locator('#password').fill('admin');
    await page.locator('#login-form button[type="submit"]').click();
    await expect(page.locator('#editor')).toBeVisible();
    await page.getByRole('tab', { name: 'Kontakty' }).click();
  });

  const field = (page, name) => page.locator('#panel-contacts').getByLabel(name, { exact: true });

  test('shows the saved contacts and keeps the tab on reload', async ({ page }) => {
    await expect(page.locator('#panel-contacts')).toBeVisible();
    await expect(page.locator('#section-title')).toHaveText('Kontakty');
    await expect(page.locator('#view')).toHaveAttribute('href', '/#kontakt');
    await expect(field(page, 'Telefón')).toHaveValue('+421 912 345 678');
    await expect(field(page, 'PSČ')).toHaveValue('040 01');
    await expect(field(page, 'Facebook')).toHaveValue('');
    await expect(page).toHaveURL(/#kontakty$/);
    await page.reload();
    await expect(page.locator('#panel-contacts')).toBeVisible();
  });

  test('marks wrong fields and saves good ones', async ({ page }) => {
    await field(page, 'Telefón').fill('12345');
    await field(page, 'Facebook').fill('facebook.com/zircon');
    await page.locator('#save').click();
    await expect(page.locator('#status')).toHaveText('Opravte zvýraznené polia');
    await expect(field(page, 'Telefón')).toBeFocused();
    await expect(field(page, 'Telefón')).toHaveClass(/invalid/);
    await expect(field(page, 'Facebook')).toHaveClass(/invalid/);
    expect(saved).toBeNull();

    await field(page, 'Telefón').fill('0912 000 111');
    await field(page, 'Facebook').fill('https://www.facebook.com/zircon/');
    await page.locator('#save').click();
    await expect(page.locator('#status')).toHaveText(/^Uložené /);
    expect(saved).toMatchObject({ phone: '0912 000 111', facebook: 'https://www.facebook.com/zircon/' });
    // The server's tidy form comes back into the field
    await expect(field(page, 'Telefón')).toHaveValue('+421 912 000 111');
  });

  test('on a phone all sections are in the bottom bar without scrolling', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout only');
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(5);
    const width = page.viewportSize().width;
    for (const tab of await tabs.all()) {
      const box = await tab.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeGreaterThan(page.viewportSize().height - 80);
    }
    await page.getByRole('tab', { name: 'Recenzie' }).click();
    await expect(page.locator('#panel-reviews')).toBeVisible();
  });
});

test.describe('server code', () => {
  test('formatPhone accepts the usual ways of writing a Slovak number', () => {
    for (const input of ['0912 345 678', '+421912345678', '00421 912 345 678', '+421 912/345-678']) {
      expect(formatPhone(input)).toBe('+421 912 345 678');
    }
    expect(formatPhone('912 345 678')).toBeNull();
    expect(formatPhone('+420 912 345 678')).toBeNull();
  });

  test('normalizeContacts tidies the input and refuses mistakes', () => {
    const data = normalizeContacts({
      ...CONTACTS,
      phone: '0912345678',
      zip: '04001',
      street: '  Hlavná   1 ',
      facebook: ' ',
    });
    expect(data).toMatchObject({
      phone: '+421 912 345 678',
      zip: '040 01',
      street: 'Hlavná 1',
      facebook: '',
    });
    expect(data.updatedAt).toBeTruthy();

    expect(() => normalizeContacts({ ...CONTACTS, email: 'test@' })).toThrow('E-mail: zadajte platnú adresu');
    expect(() => normalizeContacts({ ...CONTACTS, zip: '0400' })).toThrow('PSČ');
    expect(() => normalizeContacts({ ...CONTACTS, city: '' })).toThrow('Vyplňte: Obec');
    expect(() => normalizeContacts({ ...CONTACTS, instagram: 'http://instagram.com/x' })).toThrow(
      'Instagram: zadajte celý odkaz začínajúci https://',
    );
  });
});
