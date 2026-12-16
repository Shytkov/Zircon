import { isAuthorized, json } from '../lib/prices-store.js';

// Admin login check: 204 if the password (Authorization: Bearer …) is right.
export async function POST(request) {
  if (!process.env.ADMIN_PASSWORD) {
    return json({ error: 'ADMIN_PASSWORD is not set on the server' }, { status: 500 });
  }
  if (!isAuthorized(request)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return json({ error: 'Wrong password' }, { status: 401 });
  }
  return new Response(null, { status: 204 });
}
