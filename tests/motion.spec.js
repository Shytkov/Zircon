import { test, expect } from '@playwright/test';

// Home page motion: the hero and the two cards below it animate on load (CSS only);
// "Benefity" and the quote in "O nás" wait hidden and play once when scrolled into view (reveal.js).

const animationNames = (locator) => locator.evaluate((el) => el.getAnimations().map((a) => a.animationName));

test('hero texts and the two cards below animate on load', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => animationNames(page.locator('.hero__title'))).toContain('motion-rise');
  await expect.poll(() => animationNames(page.locator('.appointment .termin'))).toContain('motion-rise');
  // Once the intro is over everything stays visible.
  await expect(page.locator('.appointment .termin')).toHaveCSS('opacity', '1', { timeout: 5000 });
  await expect(page.locator('.hero__title')).toHaveCSS('opacity', '1');
});

test('blocks below the first screen wait, then reveal once when scrolled to', async ({ page }) => {
  await page.goto('/');
  const benefits = page.locator('.benefits');
  const about = page.locator('#o-nas');
  await expect(benefits).toHaveClass(/is-reveal-wait/);
  await expect(about).toHaveClass(/is-reveal-wait/);
  await expect(benefits.locator('.benefits__list > li').first()).toHaveCSS('opacity', '0');

  await benefits.scrollIntoViewIfNeeded();
  await expect(benefits).toHaveClass(/is-revealed/);
  await expect(benefits).not.toHaveClass(/is-reveal-wait/);
  await expect(benefits.locator('.benefits__list > li').last()).toHaveCSS('opacity', '1', { timeout: 5000 });
  await expect(about).toHaveClass(/is-reveal-wait/);

  await about.scrollIntoViewIfNeeded();
  await expect(about).toHaveClass(/is-revealed/);
  // Only the quote card moves; the photo stays put.
  await expect
    .poll(() => animationNames(about.locator('.about__row > .feedback')))
    .toContain('motion-from-left');
  expect(await animationNames(about.locator('.about__photo'))).toEqual([]);
  await expect(about.locator('.signature')).toHaveText('Dr. Miklós Volujko');

  // Scrolling back up and down again does not replay it.
  await page.evaluate('window.scrollTo(0, 0)');
  await benefits.scrollIntoViewIfNeeded();
  await expect(benefits).toHaveClass(/is-revealed/);
  await expect(benefits).not.toHaveClass(/is-reveal-wait/);
});

test('service facts appear in reading order while the introduction stays still', async ({ page }) => {
  await page.goto('/sluzby/bielenie-zubov/#o-osetreni');
  const section = page.locator('#o-osetreni');
  const cards = section.locator('.service-facts__item');
  const heading = section.getByRole('heading', { level: 2 });
  await expect(section).toHaveClass(/is-revealed/);
  const position = await heading.boundingBox();
  expect(await animationNames(heading)).toEqual([]);
  expect(
    await cards.evaluateAll((items) =>
      items.map((item) => {
        const css = item.ownerDocument.defaultView.getComputedStyle(item);
        return [css.animationName, css.animationDelay, css.animationIterationCount];
      }),
    ),
  ).toEqual([
    ['motion-rise', '0.45s', '1'],
    ['motion-rise', '0.6s', '1'],
    ['motion-rise', '0.75s', '1'],
    ['motion-rise', '0.9s', '1'],
  ]);
  await expect(cards.last()).toHaveCSS('opacity', '1');
  expect(await heading.boundingBox()).toEqual(position);
});

for (const [path, selector] of [
  ['/', '#sluzby'],
  ['/sluzby/dentalna-hygiena/', '#indikacie'],
]) {
  test(`background in ${selector} moves once from the right and stays centered after a delay`, async ({
    page,
  }) => {
    await page.goto(path);
    const section = page.locator(selector);
    const firstCard = section.locator('.card').first();
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveClass(/is-revealed/);
    const position = await firstCard.boundingBox();
    const background = await section.evaluate((el) => {
      const style = el.ownerDocument.defaultView.getComputedStyle(el, '::before');
      return [
        style.animationName,
        style.animationDelay,
        style.animationIterationCount,
        style.animationFillMode,
      ];
    });
    expect(background).toEqual(['motion-background-arrival', '1s', '1', 'both']);

    await expect
      .poll(
        () =>
          section.evaluate((el) => {
            const animation = el
              .getAnimations({ subtree: true })
              .find((item) => item.animationName === 'motion-background-arrival');
            return animation?.playState;
          }),
        { timeout: 6000 },
      )
      .toBe('finished');
    expect(await firstCard.boundingBox()).toEqual(position);
    expect(
      await section.evaluate((el) => {
        const style = el.ownerDocument.defaultView.getComputedStyle(el, '::before');
        return [new el.ownerDocument.defaultView.DOMMatrixReadOnly(style.transform).m41, style.opacity];
      }),
    ).toEqual([0, '1']);
  });
}

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('service keeps its cards visible and background static', async ({ page }) => {
    await page.goto('/sluzby/zubne-vyplne/#indikacie');
    const section = page.locator('#indikacie');
    await expect(section.locator('.card').first()).toBeVisible();
    await expect(section).not.toHaveClass(/is-revealed/);
    const facts = page.locator('#o-osetreni');
    await expect(facts).not.toHaveClass(/is-reveal-wait|is-revealed/);
    await expect(facts.locator('.service-facts__item').first()).toHaveCSS('opacity', '1');
    expect(await animationNames(facts.locator('.service-facts__item').first())).toEqual([]);
    expect(
      await section.evaluate(
        (el) => el.ownerDocument.defaultView.getComputedStyle(el, '::before').animationName,
      ),
    ).toBe('none');
  });

  test('nothing animates or waits hidden', async ({ page }) => {
    await page.goto('/');
    expect(await animationNames(page.locator('.hero__title'))).toEqual([]);
    expect(await animationNames(page.locator('.appointment .termin'))).toEqual([]);
    const services = page.locator('#sluzby');
    await services.scrollIntoViewIfNeeded();
    await expect(services).not.toHaveClass(/is-reveal-wait|is-revealed/);
    const backgroundAnimation = await services.evaluate(
      (el) => el.ownerDocument.defaultView.getComputedStyle(el, '::before').animationName,
    );
    expect(backgroundAnimation).toBe('none');
    await expect(page.locator('.benefits')).not.toHaveClass(/is-reveal-wait/);
    await expect(page.locator('#o-nas')).not.toHaveClass(/is-reveal-wait/);
    await expect(page.locator('.benefits__list > li').first()).toHaveCSS('opacity', '1');
  });
});

test.describe('rotating hero title', () => {
  const PHRASES = [
    'Váš zubár v Moldave nad Bodvou',
    'Váš úsmev v dobrých rukách',
    'Moderná stomatológia s ľudským prístupom',
  ];
  const active = (page) => page.locator('.hero__phrase.is-active');

  test('shows three phrases in turn, one at a time, under the new eyebrow', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.locator('.hero__eyebrow')).toHaveText('Zubná klinika Zircon');
    await expect(page.locator('.hero__phrase')).toHaveText(PHRASES);
    await expect(active(page)).toHaveText(PHRASES[0]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(PHRASES[0]);

    for (const phrase of [PHRASES[1], PHRASES[2], PHRASES[0]]) {
      await page.clock.runFor(5500);
      await expect(active(page)).toHaveCount(1);
      await expect(active(page)).toHaveText(phrase);
      // Screen readers get only the phrase on screen.
      await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(phrase);
    }
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('stays on the first phrase', async ({ page }) => {
      await page.clock.install();
      await page.goto('/');
      await page.clock.runFor(20000);
      await expect(active(page)).toHaveText(PHRASES[0]);
    });
  });
});
