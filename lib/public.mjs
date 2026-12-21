import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { writeSeo } from './seo.mjs';

// Only browser assets belong in the static deployment. Functions read private files separately.
// Every page folder (one with index.html) must be listed here, or it is a 404 on Vercel;
// tests/deploy.spec.js checks that. ui-kit is for developers and stays out.
export const PUBLIC = ['admin', 'assets', 'cennik', 'novi-pacienti', 'sluzby', 'index.html', 'styles.css'];

export function buildPublic(out) {
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync('.')) {
    if (PUBLIC.includes(name) || (name.endsWith('.js') && !name.endsWith('.config.js'))) {
      cpSync(name, join(out, name), { recursive: true });
    }
  }
  writeSeo(out, PUBLIC);
}
