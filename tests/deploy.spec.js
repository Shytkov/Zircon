import { test, expect } from '@playwright/test';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPublic } from '../lib/public.mjs';

// Vercel serves only what lib/public.mjs copies to dist. The dev server serves the whole
// folder, so a page left out of the build works locally and is a 404 on the live site.
const NOT_PUBLIC = ['ui-kit', 'node_modules', 'test-results', 'playwright-report', 'dist'];

test('the build keeps every page and leaves private files out', () => {
  const out = mkdtempSync(join(tmpdir(), 'zircon-dist-'));
  try {
    buildPublic(out, { email: 'test@example.sk' });
    const pages = readdirSync('.', { withFileTypes: true }).filter(
      (d) => d.isDirectory() && !NOT_PUBLIC.includes(d.name) && existsSync(join(d.name, 'index.html')),
    );
    expect(pages.map((d) => d.name)).toContain('novi-pacienti');
    for (const page of pages) {
      expect(existsSync(join(out, page.name, 'index.html')), `${page.name}/index.html`).toBe(true);
    }
    expect(existsSync(join(out, 'index.html'))).toBe(true);
    for (const name of ['ui-kit', 'api', 'lib', 'data', 'releases', 'tests', 'package.json']) {
      expect(existsSync(join(out, name)), name).toBe(false);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('every page gets the e-mail from the admin, none has its own', () => {
  const out = mkdtempSync(join(tmpdir(), 'zircon-email-'));
  try {
    buildPublic(out, { email: 'test@example.sk' });
    let links = 0;
    for (const name of readdirSync(out, { recursive: true }).filter((n) => n.endsWith('.html'))) {
      const html = readFileSync(join(out, name), 'utf8');
      expect(html, name).not.toContain('{{email}}');
      for (const [, href, text] of html.matchAll(/<a\b[^>]*href="mailto:([^"]*)"[^>]*>([^<]*)/g)) {
        expect([href, text], name).toEqual(['test@example.sk', 'test@example.sk']);
        links++;
      }
      if (html.includes('class="footer__contact"')) expect(html, name).toContain('mailto:test@example.sk');
    }
    expect(links).toBeGreaterThan(0);
    expect(readFileSync(join(out, 'index.html'), 'utf8')).toContain('"email":"test@example.sk"');
    // Without the setting the build stops instead of publishing an empty or old address
    expect(() => buildPublic(out, { email: undefined })).toThrow(/e-mail/);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('SEO metadata, sitemap and robots use only the production domain', () => {
  const out = mkdtempSync(join(tmpdir(), 'zircon-seo-'));
  try {
    buildPublic(out, { email: 'test@example.sk' });
    const origin = 'https://www.zircon-clinic.sk';
    const paths = [
      '',
      'cennik/',
      'novi-pacienti/',
      'sluzby/',
      ...readdirSync('sluzby', { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join('sluzby', entry.name, 'index.html')))
        .map((entry) => `sluzby/${entry.name}/`),
    ];
    const sitemap = readFileSync(join(out, 'sitemap.xml'), 'utf8');
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
    expect(urls.sort()).toEqual(paths.map((path) => `${origin}/${path}`).sort());
    const titles = new Set();
    const descriptions = new Set();
    expect(existsSync(join(out, 'assets', 'favicon.svg'))).toBe(true);
    for (const path of paths) {
      const html = readFileSync(join(out, path, 'index.html'), 'utf8');
      expect(html).toContain(`<link rel="canonical" href="${origin}/${path}" />`);
      expect(html).toContain(`<meta property="og:url" content="${origin}/${path}" />`);
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
      const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1];
      expect(title, path).toBeTruthy();
      expect(description, path).toBeTruthy();
      titles.add(title);
      descriptions.add(description);
      expect(html).toContain(`<meta property="og:title" content="${title}" />`);
      expect(html).toContain(`<meta property="og:description" content="${description}" />`);
      expect(html).toContain('<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />');
      expect(html).toContain(`<meta property="og:image" content="${origin}/assets/hero.jpg" />`);
    }
    expect(titles.size).toBe(paths.length);
    expect(descriptions.size).toBe(paths.length);
    const admin = readFileSync(join(out, 'admin', 'index.html'), 'utf8');
    expect(admin).toMatch(/<meta name="robots" content="[^"]*noindex/);
    expect(admin).not.toContain('rel="canonical"');
    const home = readFileSync(join(out, 'index.html'), 'utf8');
    const schema = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    expect(schema['@type']).toBe('Dentist');
    expect(schema.url).toBe(`${origin}/`);
    expect(schema.address.addressCountry).toBe('SK');
    expect(readFileSync(join(out, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${origin}/sitemap.xml`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
