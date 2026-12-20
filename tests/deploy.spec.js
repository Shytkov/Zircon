import { test, expect } from '@playwright/test';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPublic } from '../lib/public.mjs';

// Vercel serves only what lib/public.mjs copies to dist. The dev server serves the whole
// folder, so a page left out of the build works locally and is a 404 on the live site.
const NOT_PUBLIC = ['ui-kit', 'node_modules', 'test-results', 'playwright-report', 'dist'];

test('the build keeps every page and leaves private files out', () => {
  const out = mkdtempSync(join(tmpdir(), 'zircon-dist-'));
  try {
    buildPublic(out);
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
