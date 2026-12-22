import { test, expect } from '@playwright/test';

// Text must stay readable: contrast of at least 4.5 (3 for large text) and no type under 13px.
// Text over gradients and photos is skipped: its background has no single colour.

const PAGES = ['/', '/cennik/', '/novi-pacienti/', '/sluzby/', '/sluzby/dentalna-hygiena/'];

// Runs in the page
/* global document, getComputedStyle, NodeFilter */
function scan() {
  const parse = (color) => {
    const [r, g, b, a = 1] = color.match(/[\d.]+/g).map(Number);
    return [r, g, b, a];
  };
  const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // The solid colour behind an element, or null over a gradient or a photo
  const background = (el) => {
    const layers = [];
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') return null;
      const color = parse(style.backgroundColor);
      if (color[3]) layers.push(color);
      if (color[3] === 1) break;
    }
    return layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255]);
  };

  const problems = new Set();
  let checked = 0;
  const check = (el, color, text) => {
    const style = getComputedStyle(el);
    const px = parseFloat(style.fontSize);
    const name = `${el.tagName.toLowerCase()}.${el.className} «${text.trim().slice(0, 30)}»`;
    if (px < 13) problems.add(`${px}px: ${name}`);
    const bg = background(el);
    if (!bg) return;
    checked += 1;
    const [light, dark] = [luminance(over(parse(color), bg)), luminance(bg)].sort((a, b) => b - a);
    const ratio = (light + 0.05) / (dark + 0.05);
    if (ratio < (px >= 24 ? 3 : 4.5)) problems.add(`contrast ${ratio.toFixed(2)}: ${name}`);
  };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.textContent.trim() || !el.checkVisibility()) continue;
    check(el, getComputedStyle(el).color, walker.currentNode.textContent);
  }
  for (const input of document.querySelectorAll('input[placeholder]')) {
    if (input.checkVisibility())
      check(input, getComputedStyle(input, '::placeholder').color, input.placeholder);
  }
  return { checked, problems: [...problems] };
}

for (const path of PAGES) {
  test(`text on ${path} is large and dark enough`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    const { checked, problems } = await page.evaluate(scan);
    expect(checked).toBeGreaterThan(10);
    expect(problems).toEqual([]);
  });
}

test('text in the booking popup is large and dark enough', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('[data-modal-open]').first().click();
  const dialog = page.locator('dialog[open]');
  expect((await page.evaluate(scan)).problems).toEqual([]);

  // the form with its validation errors, then WhatsApp
  await dialog.locator('.choice').first().click();
  await dialog.locator('[type="submit"]').click();
  await expect(dialog.locator('.field__error').first()).toBeVisible();
  expect((await page.evaluate(scan)).problems).toEqual([]);
  await dialog.locator('.modal__back').click();
  await dialog.locator('.choice').last().click();
  await expect(dialog.locator('.btn--whatsapp')).toBeVisible();
  expect((await page.evaluate(scan)).problems).toEqual([]);
});

test('titles step down: first screen, section, block, card', async ({ page }) => {
  await page.goto('/');
  const sizes = [];
  for (const selector of ['.hero__title', '.section-title', '.block-title', '.card__title']) {
    sizes.push(
      await page
        .locator(selector)
        .first()
        .evaluate((el) => parseFloat(el.ownerDocument.defaultView.getComputedStyle(el).fontSize)),
    );
  }
  expect(sizes).toEqual([...new Set(sizes)].sort((a, b) => b - a));
});

test('home page fits a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const extra = await page.evaluate('document.documentElement.scrollWidth - innerWidth');
  expect(extra).toBe(0);
});

test('text in the admin components is dark enough, "unsaved changes" included', async ({ page }) => {
  await page.goto('/ui-kit/admin.html');
  await page.locator('#demo-input').fill('Zmena');
  await expect(page.locator('#sample-status')).toHaveText('Neuložené zmeny');
  const { problems } = await page.evaluate(scan);
  expect(problems).toEqual([]);
});
