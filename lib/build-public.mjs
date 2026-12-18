import { cpSync, mkdirSync, readdirSync } from 'node:fs';

// Only browser assets belong in the static deployment. Functions read private files separately.
mkdirSync('dist');
for (const name of readdirSync('.')) {
  if (
    ['admin', 'assets', 'cennik', 'sluzby', 'index.html', 'styles.css'].includes(name) ||
    (name.endsWith('.js') && !name.endsWith('.config.js'))
  ) {
    cpSync(name, 'dist/' + name, { recursive: true });
  }
}
