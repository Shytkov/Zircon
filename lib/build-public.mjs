import { loadJson } from './json-store.js';
import { buildPublic } from './public.mjs';

// Vercel build command (vercel.json): copies the public files to dist, with the e-mail from the
// admin as the fallback in the HTML. An unreachable store must not block a deployment: the
// pages then keep the e-mail they were committed with.
let email;
try {
  email = (await loadJson('contacts'))?.email;
} catch (err) {
  console.warn('Contacts not loaded, pages keep the e-mail from the HTML:', err.message);
}
buildPublic('dist', { email });
