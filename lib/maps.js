// The clinic's Google Maps listing, set in the admin ("Kontakty" → "Odkaz na Mapy Google").
// The owner pastes the link Google Maps gives under "Zdieľať" (https://maps.app.goo.gl/…) or the
// full address of the listing; on save the short link is followed to the full one, which holds
// the listing's id (cid: the map, "Otvoriť v Mapách") and its name (route for "Navigovať").

const SHORT_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl']);
const isGoogleHost = (host) => /^(www\.|maps\.)?google\.[a-z.]{2,6}$/.test(host);

export const MAPS_LINK_ERROR =
  'Odkaz na Mapy Google: v Mapách Google otvorte kliniku, kliknite na „Zdieľať“ a skopírujte odkaz';

// Is this a link Google Maps could have given for a place? (Checked before anything is fetched.)
export function isMapsLink(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (url.hostname === 'maps.app.goo.gl') return url.pathname.length > 1;
  if (url.hostname === 'goo.gl') return url.pathname.startsWith('/maps/');
  return isGoogleHost(url.hostname) && (url.pathname.startsWith('/maps') || url.searchParams.has('cid'));
}

// Listing id and name from a full Google Maps address, or null when it names no place.
// ".../maps/place/Name/@…/data=…!1s0x473f1b910ecc3249:0x490df2898dbd31df…" or "...?cid=5264…".
export function parseMapsUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!isGoogleHost(url.hostname)) return null;
  let cid = url.searchParams.get('cid');
  if (!/^\d{1,20}$/.test(cid || '')) {
    const feature = /!1s0x[0-9a-f]+:0x([0-9a-f]{1,16})/i.exec(url.pathname);
    cid = feature ? BigInt(`0x${feature[1]}`).toString() : null;
  }
  if (!cid) return null;
  const place = /\/maps\/place\/([^/]+)/.exec(url.pathname);
  const name = place ? decodeURIComponent(place[1].replace(/\+/g, ' ')).trim() : '';
  return { cid, name };
}

// Follows a short link (a few redirects at most) and returns { cid, name } of the listing.
export async function resolveMapsLink(value, fetchImpl = fetch) {
  let current = value;
  for (let hop = 0; hop < 4; hop++) {
    const found = parseMapsUrl(current);
    if (found) return found;
    const host = new URL(current).hostname;
    if (!SHORT_HOSTS.has(host)) break;
    let res;
    try {
      res = await fetchImpl(current, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
    } catch {
      throw new Error('Odkaz na Mapy Google: Mapy Google teraz neodpovedajú, skúste to znova');
    }
    const next = res.headers.get('location');
    if (!next) break;
    current = new URL(next, current).href;
  }
  throw new Error(MAPS_LINK_ERROR);
}
