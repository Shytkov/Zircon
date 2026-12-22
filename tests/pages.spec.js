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
  // Live map shows the clinic's Google Maps listing
  await expect(page.locator('.contact__map iframe')).toHaveAttribute('src', /cid=5264130212068405727/);
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

for (const path of ['/', '/cennik/', '/novi-pacienti/', '/sluzby/', '/sluzby/dentalna-hygiena/']) {
  test(`${path} has one main block and no skipped heading levels`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('main')).toHaveCount(1);
    const levels = await page
      .locator('main')
      .getByRole('heading')
      .evaluateAll((headings) => headings.map((h) => Number(h.tagName[1])));
    expect(levels[0]).toBe(1);
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1));
  });
}

test('block heads look the same everywhere: one title size and one gap', async ({ page }) => {
  const titles = [];
  const gaps = [];
  for (const path of ['/', '/cennik/', '/sluzby/dentalna-hygiena/']) {
    await page.goto(path);
    const heads = await page.locator('main .block-title').evaluateAll((els) =>
      els.map((el) => {
        const style = el.ownerDocument.defaultView.getComputedStyle(el);
        const before = el.closest('.block-head') && el.previousElementSibling;
        return {
          title: [style.fontSize, style.fontWeight, style.letterSpacing, style.lineHeight].join(' '),
          gap: before && el.getBoundingClientRect().top - before.getBoundingClientRect().bottom,
        };
      }),
    );
    expect(heads.length, path).toBeGreaterThan(0);
    titles.push(...heads.map((head) => head.title));
    gaps.push(...heads.map((head) => head.gap).filter((gap) => gap !== null));
  }
  expect(new Set(titles).size, titles.join(', ')).toBe(1);
  expect(gaps.length).toBeGreaterThan(1);
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
});

test('keyboard focus shows the same ring, white on dark blocks', async ({ page }) => {
  await page.goto('/');
  // focus() counts as keyboard focus only after a key press
  await page.keyboard.press('Tab');
  const ring = async (selector) => {
    const el = page.locator(selector).first();
    await el.focus();
    return el.evaluate((node) => {
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      return [style.outlineStyle, style.outlineWidth, style.outlineOffset, style.outlineColor].join(' ');
    });
  };
  const blue = 'solid 2px 3px rgb(14, 84, 174)';
  const white = 'solid 2px 3px rgb(255, 255, 255)';
  expect(await ring('.hero .btn')).toBe(blue);
  expect(await ring('.termin .btn')).toBe(blue);
  expect(await ring('.insurers__item')).toBe(blue);
  expect(await ring('.appointment__patients .btn')).toBe(white);
  expect(await ring('.promo__box .btn')).toBe(white);
  expect(await ring('.footer__nav a')).toBe(white);
});

test('the pink accent line has one length on every page', async ({ page }) => {
  const sizes = [];
  for (const path of ['/', '/novi-pacienti/', '/sluzby/dentalna-hygiena/']) {
    await page.goto(path);
    const line = page.locator('main .accent-line').first();
    sizes.push(await line.evaluate((el) => `${el.offsetWidth}x${el.offsetHeight}`));
  }
  expect(new Set(sizes).size, sizes.join(', ')).toBe(1);
});

test('contact block links', async ({ page }) => {
  await page.goto('/');
  const contact = page.locator('#kontakt');
  await expect(contact.getByRole('link', { name: '+421 951 486 925' })).toHaveAttribute(
    'href',
    'tel:+421951486925',
  );
  await expect(contact.getByRole('link', { name: 'Navigovať' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/dir/?api=1&destination=Zubna+ambulanci%C3%A1+ZIRCON,+Ro%C5%BE%C5%88avsk%C3%A1+605/15,+045+01+Moldava+nad+Bodvou',
  );
  await expect(contact.getByRole('link', { name: 'Otvoriť v Mapách Google' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps?cid=5264130212068405727',
  );
  await expect(contact.getByRole('link', { name: 'dentalcliniczirkon@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:dentalcliniczirkon@gmail.com',
  );
  await expect(contact.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    /facebook\.com\/zubna\.ambulancia\.zircon/,
  );
  await expect(contact.getByRole('link', { name: 'Google Mapy' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps?cid=5264130212068405727',
  );
  await expect(contact.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/zircon_clinic/',
  );
});

test('home page shows partner health insurers', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('section.insurers');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('S vašou poisťovňou sa dohodneme');
  const logos = section.locator('.insurers__item img');
  await expect(logos).toHaveCount(3);
  for (const logo of await logos.all()) {
    await logo.scrollIntoViewIfNeeded();
    await expect(logo).toBeVisible();
    await expect(logo).not.toHaveAttribute('alt', '');
    // The SVG really loaded (a broken image has naturalWidth 0)
    expect(await logo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
  // Each logo links to its insurer's site in a new tab
  const links = section.locator('a.insurers__item');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/www\.(dovera|vszp|union)\.sk\//);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
  // Sits right after the Benefits section
  await expect(page.locator('section.benefits + section.insurers')).toHaveCount(1);
});

test('price list page', async ({ page, baseURL }) => {
  const errors = collectErrors(page, baseURL);
  await page.goto('/cennik/');
  await expect(page.locator('#pricing-list .price-table').first()).toBeVisible();
  await expect(page.locator('#pricing-list .price-table tbody tr').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('price list booking opens the popup without leaving Cenník', async ({ page }) => {
  await page.goto('/cennik/');
  const url = page.url();
  const bookingLink = page.locator('.header').getByRole('link', { name: 'Dohodnúť termín', exact: true });
  await bookingLink.click();
  const dialog = page.locator('#booking-modal');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName('Dohodnúť termín');
  await expect(page).toHaveURL(url);
  await dialog.getByRole('button', { name: 'Zavolajte mi' }).click();
  await expect(dialog.getByRole('textbox', { name: 'Meno a priezvisko' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(bookingLink).toBeFocused();
});

test('admin shows the login form', async ({ page, baseURL }) => {
  const errors = collectErrors(page, baseURL);
  await page.goto('/admin/');
  await expect(page.locator('#login-form')).toBeVisible();
  await expect(page.locator('#editor')).toBeHidden();
  expect(errors).toEqual([]);
});

// Vercel serves /admin without redirecting to /admin/, so the page's own files must not be
// linked relative to the address (admin.css would load from /admin.css and 404).
for (const path of ['/admin', '/ui-kit']) {
  test(`${path} without a trailing slash loads its styles and scripts`, async ({ page, baseURL }) => {
    const errors = collectErrors(page, baseURL);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}

test('admin without a trailing slash is working', async ({ page }) => {
  await page.goto('/admin');
  await page.locator('#password').fill('zzz-wrong');
  await page.getByRole('button', { name: 'Prihlásiť sa' }).click();
  await expect(page.locator('#login-error')).toHaveText('Nesprávne heslo'); // admin.js is running
});

test('admin rejects a wrong password', async ({ page }) => {
  await page.goto('/admin/');
  await page.locator('#password').fill('definitely-wrong');
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator('#login-error')).toBeVisible();
  await expect(page.locator('#editor')).toBeHidden();
});

test.describe('header and footer on every page', () => {
  const pages = ['/', '/cennik/', '/sluzby/', '/sluzby/zubna-chirurgia/'];
  for (const path of pages) {
    test(path, async ({ page }) => {
      await page.goto(path);
      // Header stays on top while scrolling
      const header = page.locator('.header');
      await expect(header).toHaveCSS('position', 'sticky');
      const cta = header.getByRole('link', { name: 'Dohodnúť termín' });
      await expect(cta).toBeVisible();
      await expect(cta).toHaveAttribute('href', /#kontakt$/);

      const footer = page.locator('.footer');
      await footer.scrollIntoViewIfNeeded();
      await expect(footer.getByRole('link', { name: 'Cenník' })).toHaveAttribute('href', '/cennik/');
      await expect(footer.locator('a[href^="tel:"]')).toHaveAttribute('href', 'tel:+421951486925');
      await expect(footer.locator('a[href^="mailto:"]')).toHaveText('dentalcliniczirkon@gmail.com');
      await expect(footer).toContainText('Rožňavská 605/15');
    });
  }
});
