/* global document, window */
import { test, expect } from '@playwright/test';

// "Noví pacienti": the light that follows the mouse over the background of the route.

const PAGE = '/novi-pacienti/';

// Distance from the centre of the light to a point in the window
const distance = (page, x, y) =>
  page.locator('.patient-route__glow').evaluate(
    (glow, point) => {
      const box = glow.getBoundingClientRect();
      return Math.hypot(box.x + box.width / 2 - point.x, box.y + box.height / 2 - point.y);
    },
    { x, y },
  );

async function openRoute(page) {
  await page.goto(PAGE);
  await page.evaluate(() => {
    const top = document.querySelector('.patient-route').getBoundingClientRect().top;
    window.scrollTo({ top: top + window.scrollY, behavior: 'instant' });
  });
}

test('the light follows the mouse, stays with it on scroll and goes out outside the route', async ({
  page,
}) => {
  await openRoute(page);
  const glow = page.locator('.patient-route__glow');
  await expect(glow).toHaveCSS('opacity', '0');

  await page.mouse.move(120, 300);
  await expect(glow).toHaveCSS('opacity', '1');
  await page.mouse.move(250, 450);
  await expect.poll(() => distance(page, 250, 450)).toBeLessThan(2);

  await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'instant' }));
  await expect.poll(() => distance(page, 250, 450)).toBeLessThan(2);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.mouse.move(120, 200);
  await expect(glow).toHaveCSS('opacity', '0');
});

test('the light does not cover the content or widen the page', async ({ page }) => {
  await openRoute(page);
  const width = page.viewportSize().width;
  await page.mouse.move(width - 20, 400);
  await expect(page.locator('.patient-route__glow')).toHaveCSS('opacity', '1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

  await page.locator('.patient-route__copy .btn').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('there is no light for touch or with reduced motion', async ({ page }) => {
  await openRoute(page);
  const glow = page.locator('.patient-route__glow');
  await page.locator('.patient-route').dispatchEvent('pointermove', {
    pointerType: 'touch',
    clientX: 150,
    clientY: 300,
  });
  await expect(glow).not.toHaveClass(/is-on/);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openRoute(page);
  await page.mouse.move(150, 300);
  await page.mouse.move(160, 320);
  await expect(glow).not.toHaveClass(/is-on/);
});
