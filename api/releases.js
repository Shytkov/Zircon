import { isAuthorized } from '../lib/json-store.js';
import { readReleases } from '../lib/releases.js';

export async function GET(request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!isAuthorized(request)) return new Response(null, { status: 404, headers });
  return Response.json(readReleases(), { headers });
}
