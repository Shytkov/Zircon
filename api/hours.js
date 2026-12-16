import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeHours } from '../lib/hours.js';

// Opening hours: the home page reads them here (GET), the admin replaces them (PUT).
export const { GET, PUT } = jsonDocumentApi('hours', normalizeHours, { maxBytes: 10_000 });
