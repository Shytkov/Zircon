import { loadPrices, savePrices, normalizePrices, isAuthorized, json } from '../lib/prices-store.js';

// Public: the site reads the price list here. Cached at the edge for a short time.
export async function GET(request) {
  try {
    const data = await loadPrices();
    const fresh = new URL(request.url).searchParams.has('fresh');
    return json(data, {
      // Browsers always revalidate; Vercel's CDN keeps it for 30 s.
      headers: fresh
        ? { 'cache-control': 'no-store' }
        : {
            'cache-control': 'no-cache',
            'vercel-cdn-cache-control': 'max-age=30, stale-while-revalidate=300',
          },
    });
  } catch (err) {
    console.error(err);
    return json({ error: 'Failed to load price list' }, { status: 500 });
  }
}

// Admin: replace the whole price list.
export async function PUT(request) {
  if (!isAuthorized(request)) return json({ error: 'Unauthorized' }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 200_000) return json({ error: 'Price list is too large' }, { status: 413 });
  let data;
  try {
    data = normalizePrices(JSON.parse(raw));
  } catch (err) {
    return json({ error: err.message }, { status: 400 });
  }
  try {
    await savePrices(data);
    return json(data);
  } catch (err) {
    console.error(err);
    return json({ error: err.message || 'Failed to save' }, { status: 500 });
  }
}
