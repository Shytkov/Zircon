import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeContacts } from '../lib/contacts.js';

// The clinic's contacts: every page reads them here (GET), the admin replaces them (PUT).
export const { GET, PUT } = jsonDocumentApi('contacts', normalizeContacts, { maxBytes: 5_000 });
