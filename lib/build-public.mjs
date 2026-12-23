import { loadJson } from './json-store.js';
import { buildPublic } from './public.mjs';

// Vercel build command (vercel.json): copies the public files to dist and puts the clinic's e-mail
// from the admin into the pages. If the settings cannot be read, the build stops: Vercel then keeps
// the previous version online instead of publishing pages without an e-mail or with an old one.
const { email } = await loadJson('contacts');
buildPublic('dist', { email });
console.log(`E-mail in the pages: ${email}`);
