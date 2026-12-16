// Price list storage.
// On Vercel: one JSON blob in Vercel Blob (needs BLOB_READ_WRITE_TOKEN, set when a Blob store
// is connected to the project). Locally without a token: data/prices.local.json.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';

const BLOB_PATH = 'prices.json';
const BLOB_ACCESS = process.env.BLOB_ACCESS === 'public' ? 'public' : 'private';
const DEFAULT_FILE = new URL('../data/prices.default.json', import.meta.url);
const LOCAL_FILE = new URL('../data/prices.local.json', import.meta.url);

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

async function readJsonFile(url) {
  try {
    return JSON.parse(await readFile(url, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function loadPrices() {
  let data = null;
  if (useBlob()) {
    const res = await get(BLOB_PATH, { access: BLOB_ACCESS, useCache: false });
    if (res && res.statusCode === 200) data = await new Response(res.stream).json();
  } else {
    data = await readJsonFile(LOCAL_FILE);
  }
  return data ?? (await readJsonFile(DEFAULT_FILE));
}

export async function savePrices(data) {
  const body = JSON.stringify(data, null, 2);
  if (useBlob()) {
    await put(BLOB_PATH, body, {
      access: BLOB_ACCESS,
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
  } else if (process.env.VERCEL) {
    throw new Error('Blob store is not connected: BLOB_READ_WRITE_TOKEN is missing.');
  } else {
    await writeFile(LOCAL_FILE, body, 'utf8');
  }
}

// ---------- validation ----------
const LIMITS = { categories: 50, items: 200, text: 300 };

function text(value, field) {
  if (value == null) return '';
  if (typeof value !== 'string') throw new Error(`${field}: expected text`);
  const v = value.trim();
  if (v.length > LIMITS.text) throw new Error(`${field}: too long (max ${LIMITS.text})`);
  return v;
}

export function normalizePrices(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.categories)) {
    throw new Error('Invalid price list');
  }
  if (input.categories.length > LIMITS.categories) throw new Error('Too many categories');
  return {
    note: text(input.note, 'note'),
    categories: input.categories.map((c, ci) => {
      if (!c || !Array.isArray(c.items)) throw new Error(`Category ${ci + 1}: invalid`);
      if (c.items.length > LIMITS.items) throw new Error(`Category ${ci + 1}: too many items`);
      const title = text(c.title, `Category ${ci + 1} title`);
      if (!title) throw new Error(`Category ${ci + 1}: title is empty`);
      return {
        title,
        items: c.items.map((it, ii) => {
          const where = `${title}, row ${ii + 1}`;
          const name = text(it?.name, `${where} name`);
          if (!name) throw new Error(`${where}: name is empty`);
          return {
            name,
            price: text(it?.price, `${where} price`),
            price2: text(it?.price2, `${where} price2`),
            note: text(it?.note, `${where} note`),
          };
        }),
      };
    }),
    updatedAt: new Date().toISOString(),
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
