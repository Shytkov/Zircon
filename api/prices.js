import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizePrices } from '../lib/prices.js';

// Price list: /cennik/ reads it here (GET), the admin replaces the whole list (PUT).
export const { GET, PUT } = jsonDocumentApi('prices', normalizePrices);
