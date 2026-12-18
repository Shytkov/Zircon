// Small JSON documents (price list, opening hours) kept in one place.
// On Vercel: one blob per document in Vercel Blob (needs BLOB_READ_WRITE_TOKEN, set when a Blob
// store is connected to the project). Locally without a token: data/<name>.local.json.
// If nothing has been saved yet, data/<name>.default.json is served.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';

const BLOB_ACCESS = process.env.BLOB_ACCESS === 'public' ? 'public' : 'private';
const dataFile = (name, kind) => new URL(`../data/${name}.${kind}.json`, import.meta.url);

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

async function readJsonFile(url) {
  try {
    return JSON.parse(await readFile(url, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function loadJson(name) {
  let data = null;
  if (useBlob()) {
    const res = await get(`${name}.json`, { access: BLOB_ACCESS, useCache: false });
    if (res && res.statusCode === 200) data = await new Response(res.stream).json();
  } else {
    data = await readJsonFile(dataFile(name, 'local'));
  }
  return data ?? (await readJsonFile(dataFile(name, 'default')));
}

export async function saveJson(name, data) {
  const body = JSON.stringify(data, null, 2);
  if (useBlob()) {
    await put(`${name}.json`, body, {
      access: BLOB_ACCESS,
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
  } else if (process.env.VERCEL) {
    throw new Error('Blob store is not connected: BLOB_READ_WRITE_TOKEN is missing.');
  } else {
    await writeFile(dataFile(name, 'local'), body, 'utf8');
  }
}

// Shared GET / PUT handlers for one document: public read (or admin-only with `adminOnly`),
// admin-only replace. `empty` is served when nothing has been saved and there is no default file.
export function jsonDocumentApi(
  name,
  normalize,
  { maxBytes = 200_000, adminOnly = false, empty = null } = {},
) {
  return {
    async GET(request) {
      if (adminOnly && !isAuthorized(request)) return json({ error: 'Unauthorized' }, { status: 401 });
      try {
        const data = (await loadJson(name)) ?? empty;
        const fresh = adminOnly || new URL(request.url).searchParams.has('fresh');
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
        return json({ error: `Failed to load ${name}` }, { status: 500 });
      }
    },
    async PUT(request) {
      if (!isAuthorized(request)) return json({ error: 'Unauthorized' }, { status: 401 });
      const raw = await request.text();
      if (raw.length > maxBytes) return json({ error: 'Document is too large' }, { status: 413 });
      let data;
      try {
        data = await normalize(JSON.parse(raw)); // may be async (contacts look up Google Maps)
      } catch (err) {
        return json({ error: err.message }, { status: 400 });
      }
      try {
        await saveJson(name, data);
        return json(data);
      } catch (err) {
        console.error(err);
        return json({ error: err.message || 'Failed to save' }, { status: 500 });
      }
    },
  };
}

// ---------- auth ----------
const digest = (s) => createHash('sha256').update(String(s)).digest();

export function isAuthorized(request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const header = request.headers.get('authorization') || '';
  const given = header.startsWith('Bearer ') ? header.slice(7) : '';
  return given.length > 0 && timingSafeEqual(digest(given), digest(expected));
}

export const json = (data, init = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { 'content-type': 'application/json; charset=utf-8', ...(init.headers || {}) },
  });
