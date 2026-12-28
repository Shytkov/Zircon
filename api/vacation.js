import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeVacation } from '../lib/vacation.js';

export const { GET, PUT } = jsonDocumentApi('vacation', normalizeVacation, {
  maxBytes: 512,
  empty: { start: '', end: '' },
});
