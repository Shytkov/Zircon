import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeHero } from '../lib/hero.js';

// Home page hero texts: hero-title.js reads them here (GET), the admin replaces them (PUT).
export const { GET, PUT } = jsonDocumentApi('hero', normalizeHero, { maxBytes: 5_000 });
