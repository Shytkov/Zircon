// The clinic's contacts, edited in the admin ("Kontakty") and put into every page by /contacts.js.
// Phone is a Slovak number kept as "+421 xxx xxx xxx" (WhatsApp uses the same number),
// the address is street + PSČ + town, Facebook and Instagram are optional https links, and the
// optional Google Maps link (lib/maps.js) is checked here and turned into the listing on save.
import { isMapsLink, MAPS_LINK_ERROR, resolveMapsLink } from './maps.js';

export const MAX_TEXT = 120;
export const MAX_URL = 300;

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

// "0951 486 925", "+421951486925", "00421 951 486 925" → "+421 951 486 925"; anything else → null.
export function formatPhone(value) {
  let digits = clean(value).replace(/[\s/-]/g, '');
  if (/^\+421\d{9}$/.test(digits)) digits = digits.slice(4);
  else if (/^00421\d{9}$/.test(digits)) digits = digits.slice(5);
  else if (/^0\d{9}$/.test(digits)) digits = digits.slice(1);
  else return null;
  return `+421 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

function text(value, label) {
  const v = clean(value);
  if (!v) throw new Error(`Vyplňte: ${label}`);
  if (v.length > MAX_TEXT) throw new Error(`${label}: najviac ${MAX_TEXT} znakov`);
  return v;
}

function link(value, label) {
  const v = clean(value);
  if (!v) return '';
  let url;
  try {
    url = new URL(v);
  } catch {
    url = null;
  }
  if (!url || url.protocol !== 'https:' || v.length > MAX_URL) {
    throw new Error(`${label}: zadajte celý odkaz začínajúci https://`);
  }
  return url.href;
}

export function normalizeContacts(input) {
  if (!input || typeof input !== 'object') throw new Error('Neplatné kontakty');
  const phone = formatPhone(input.phone);
  if (!phone) throw new Error('Telefón: zadajte slovenské číslo v tvare +421 xxx xxx xxx');
  const email = clean(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > MAX_TEXT) {
    throw new Error('E-mail: zadajte platnú adresu');
  }
  const zipDigits = clean(input.zip).replace(/\s/g, '');
  if (!/^\d{5}$/.test(zipDigits)) throw new Error('PSČ: zadajte 5 číslic, napr. 045 01');
  return {
    phone,
    email,
    street: text(input.street, 'Ulica a číslo'),
    zip: `${zipDigits.slice(0, 3)} ${zipDigits.slice(3)}`,
    city: text(input.city, 'Obec'),
    facebook: link(input.facebook, 'Facebook'),
    instagram: link(input.instagram, 'Instagram'),
    maps: mapsLink(input.maps),
    updatedAt: new Date().toISOString(),
  };
}

function mapsLink(value) {
  const v = clean(value);
  if (!v) return '';
  if (v.length > MAX_URL || !isMapsLink(v)) throw new Error(MAPS_LINK_ERROR);
  return v;
}

// normalizeContacts + the Google Maps listing behind the link (id for the map, name for the route).
export async function normalizeContactsWithMaps(input, fetchImpl) {
  const contacts = normalizeContacts(input);
  const place = contacts.maps ? await resolveMapsLink(contacts.maps, fetchImpl) : null;
  return { ...contacts, mapsCid: place?.cid || '', mapsName: place?.name || '' };
}
