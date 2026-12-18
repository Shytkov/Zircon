import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeContactsWithMaps } from '../lib/contacts.js';

// The clinic's contacts: every page reads them here (GET), the admin replaces them (PUT).
// Saving follows the Google Maps link to the clinic's listing (lib/maps.js).
export const { GET, PUT } = jsonDocumentApi('contacts', (input) => normalizeContactsWithMaps(input), {
  maxBytes: 5_000,
});
