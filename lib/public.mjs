import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeSeo } from './seo.mjs';

// Only browser assets belong in the static deployment. Functions read private files separately.
// Every page folder (one with index.html) must be listed here, or it is a 404 on Vercel;
// tests/deploy.spec.js checks that. ui-kit is for developers and stays out.
export const PUBLIC = ['admin', 'assets', 'cennik', 'novi-pacienti', 'sluzby', 'index.html', 'styles.css'];

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Pages hold {{email}} in place of the clinic's e-mail: it is written only in the admin ("Kontakty").
// The build and the dev server fill it in; contacts.js then keeps the open page up to date.
export function fillEmail(html, email) {
  if (!html.includes('{{email}}')) return html;
  if (!email) throw new Error('The contacts have no e-mail for {{email}} in the pages');
  return html.replaceAll('{{email}}', () => escapeHtml(email));
}

export function buildPublic(out, { email }) {
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync('.')) {
    if (PUBLIC.includes(name) || (name.endsWith('.js') && !name.endsWith('.config.js'))) {
      cpSync(name, join(out, name), { recursive: true });
    }
  }
  for (const name of readdirSync(out, { recursive: true })) {
    if (!name.endsWith('.html')) continue;
    const path = join(out, name);
    writeFileSync(path, fillEmail(readFileSync(path, 'utf8'), email));
  }
  writeSeo(out, PUBLIC, { email });
}
