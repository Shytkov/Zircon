import { isAuthorized } from '../lib/json-store.js';
import { readReleases } from '../lib/releases.js';

export async function GET(request) {
  if (!isAuthorized(request)) return Response.json({ error: 'Nesprávne heslo' }, { status: 401 });
  return Response.json(readReleases(), { headers: { 'Cache-Control': 'private, no-store' } });
}
