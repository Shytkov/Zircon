import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeSeo } from './seo.mjs';

// Only browser assets belong in the static deployment. Functions read private files separately.
// Every page folder (one with index.html) must be listed here, or it is a 404 on Vercel;
// tests/deploy.spec.js checks that. ui-kit is for developers and stays out.
export const PUBLIC = ['admin', 'assets', 'cennik', 'novi-pacienti', 'sluzby', 'index.html', 'styles.css'];

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// contacts.js updates the e-mail in the browser; this is what visitors see until then or without it.
function writeEmail(out, email) {
  const value = escapeHtml(email);
  for (const name of readdirSync(out, { recursive: true })) {
    if (!name.endsWith('.html')) continue;
    const path = join(out, name);
    const html = readFileSync(path, 'utf8').replace(
      /(<a\b[^>]*\bhref="mailto:)[^"]*("[^>]*>)([^<]*)/g,
      (_, start, end, text) => start + value + end + (text.includes('@') ? value : text),
    );
    writeFileSync(path, html);
  }
}

export function buildPublic(out, { email } = {}) {
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync('.')) {
    if (PUBLIC.includes(name) || (name.endsWith('.js') && !name.endsWith('.config.js'))) {
      cpSync(name, join(out, name), { recursive: true });
    }
  }
  if (email) writeEmail(out, email);
  writeSeo(out, PUBLIC);
}
